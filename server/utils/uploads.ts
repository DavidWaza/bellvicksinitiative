import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { H3Event } from "h3";
import {
  UPLOAD_FIELD,
  UPLOAD_RULES,
  type UploadAsk,
  type UploadGrant,
  type UploadPurpose,
} from "../../app/shared/uploads";

/**
 * Direct uploads, server side (app/shared/uploads.ts has the rules).
 *
 *   grantUploads()     one-time links to PUT each file into private-uploads/incoming/<date>/…,
 *                      plus a signed TICKET listing exactly those files (valid 2 hours).
 *   readUploadedForm() when the form arrives: checks the ticket, fetches each file, checks its
 *                      real type (from its bytes) and size, and hands the endpoint the same
 *                      "parts" it used to read from multipart, so its own checks stay as they are.
 *   sweepIncoming()    deletes anything left in incoming/ after a day (hourly cron).
 *
 * The browser never gets a Supabase key: only links that can upload one file to one path.
 * Needs the database (dbEnabled); without it, forms with files can't be sent.
 */
const BUCKET = "private-uploads";
const TICKET_SECONDS = 2 * 60 * 60;
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

interface Ticket {
  /** purpose */
  p: UploadPurpose;
  /** files: [field, path] */
  f: [string, string][];
  /** expires (unix seconds) */
  e: number;
}

/** A key for signing tickets, derived from the service-role key (never sent anywhere). */
function ticketKey(): Buffer {
  return createHash("sha256")
    .update(`bellvicks-upload-ticket:${useRuntimeConfig().supabaseServiceRoleKey}`)
    .digest();
}
const sign = (payload: string) =>
  createHmac("sha256", ticketKey()).update(payload).digest("base64url");

function makeTicket(t: Ticket): string {
  const payload = Buffer.from(JSON.stringify(t)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function readTicket(raw: unknown, purpose: UploadPurpose): Ticket | null {
  if (typeof raw !== "string" || raw.length > 8000) return null;
  const [payload, mac] = raw.split(".");
  if (!payload || !mac) return null;
  const a = Buffer.from(mac);
  const b = Buffer.from(sign(payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const t = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Ticket;
    if (t.p !== purpose || t.e < Date.now() / 1000 || !Array.isArray(t.f)) return null;
    return t;
  } catch {
    return null;
  }
}

/** The file's real type from its first bytes (never trust the name or the browser's label). */
export function sniff(data: Buffer): string | null {
  if (data.length > 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff)
    return "image/jpeg";
  if (
    data.length > 8 &&
    data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return "image/png";
  if (
    data.length > 12 &&
    data.toString("ascii", 0, 4) === "RIFF" &&
    data.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  if (data.length > 5 && data.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  return null;
}

/** POST /api/uploads: checks what the browser wants to send and hands out the links. */
export async function grantUploads(event: H3Event, ask: UploadAsk): Promise<UploadGrant | string> {
  const rule = UPLOAD_RULES[ask.purpose];
  if (!rule) return "Unknown form.";
  const files = Array.isArray(ask.files) ? ask.files : [];
  if (!files.length) return "No files to send.";
  if (files.length > rule.maxFiles)
    return `At most ${rule.maxFiles} file${rule.maxFiles === 1 ? "" : "s"} can be sent with this form.`;
  for (const f of files) {
    if (!UPLOAD_FIELD.test(String(f?.field))) return "A file is missing its name.";
    if (!rule.types.includes(String(f.type))) return "That kind of file can't be sent here.";
    if (!Number.isFinite(f.bytes) || f.bytes <= 0) return "A file looks empty.";
    if (f.bytes > rule.maxBytes)
      return `A file is too large (the limit is ${Math.round(rule.maxBytes / 1024 / 1024)} MB).`;
  }

  const day = new Date().toISOString().slice(0, 10);
  const folder = `incoming/${day}/${randomUUID()}`;
  const counts: Record<string, number> = {};
  const db = serviceClient();
  const made = await Promise.all(
    files.map(async (f) => {
      counts[f.field] = (counts[f.field] ?? 0) + 1;
      const path = `${folder}/${f.field}-${counts[f.field]}.${EXT[f.type]}`;
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path);
      return error || !data ? null : { field: f.field, path, url: data.signedUrl };
    }),
  );
  if (made.some((m) => m === null))
    return "We couldn't prepare the upload just now. Please try again.";
  const links = made as { field: string; path: string; url: string }[];
  return {
    ticket: makeTicket({
      p: ask.purpose,
      f: links.map((l) => [l.field, l.path]),
      e: Math.floor(Date.now() / 1000) + TICKET_SECONDS,
    }),
    links: links.map(({ field, url }) => ({ field, url })),
  };
}

/** A file part, shaped like readMultipartFormData's (type = the REAL type, from the bytes). */
export interface UploadedPart {
  name: string;
  data: Buffer;
  type: string;
  filename: string;
}

/**
 * Reads a form sent as JSON `{ fields: { name: text }, upload?: ticket }`. Returns the text fields
 * and the files as "parts" (like multipart used to), or an error message. Files that were listed
 * but never uploaded are skipped (the endpoint's own checks decide whether that's allowed).
 * `discard()` removes the uploaded copies once the endpoint has filed them.
 */
export async function readUploadedForm(
  event: H3Event,
  purpose: UploadPurpose,
): Promise<{ parts: UploadedPart[]; discard: () => Promise<void> } | { error: string }> {
  const body = await readBody<{ fields?: Record<string, unknown>; upload?: unknown }>(event).catch(
    () => null,
  );
  if (!body || typeof body !== "object") return { error: "Some details were missing." };

  const parts: UploadedPart[] = Object.entries(body.fields ?? {})
    .filter(([k, v]) => UPLOAD_FIELD.test(k) && typeof v === "string" && v.length <= 200_000)
    .map(([name, v]) => ({
      name,
      data: Buffer.from(String(v), "utf8"),
      type: "text/plain",
      filename: "",
    }));

  const files = await claimUploads(body.upload, purpose);
  if ("error" in files) return files;
  return { parts: [...parts, ...files.parts], discard: files.discard };
}

/**
 * The files a ticket lists, fetched from storage and checked (real type from the bytes, size).
 * No ticket = no files. Files listed but never uploaded are skipped. `discard()` removes the
 * holding copies once the caller has filed them.
 */
export async function claimUploads(
  raw: unknown,
  purpose: UploadPurpose,
): Promise<{ parts: UploadedPart[]; discard: () => Promise<void> } | { error: string }> {
  const none = { parts: [] as UploadedPart[], discard: async () => {} };
  if (raw === undefined || raw === null || raw === "") return none;
  if (!dbEnabled()) return { error: "Files can't be received just now. Please email them to us." };
  const ticket = readTicket(raw, purpose);
  if (!ticket) return { error: "The upload expired. Please try again." };
  const rule = UPLOAD_RULES[purpose];
  const db = serviceClient();
  const parts: UploadedPart[] = [];
  const paths: string[] = [];
  for (const [field, path] of ticket.f.slice(0, rule.maxFiles)) {
    const { data: blob } = await db.storage.from(BUCKET).download(path);
    if (!blob) continue; // listed but not uploaded
    paths.push(path);
    const data = Buffer.from(await blob.arrayBuffer());
    const type = sniff(data);
    if (!type || !rule.types.includes(type))
      return { error: "One of the files isn't a photo or PDF we can read." };
    if (data.length > rule.maxBytes) return { error: "One of the files is too large." };
    parts.push({ name: field, data, type, filename: path.split("/").pop() ?? field });
  }
  return {
    parts,
    discard: async () => {
      if (paths.length)
        await serviceClient()
          .storage.from(BUCKET)
          .remove(paths)
          .catch(() => undefined);
    },
  };
}

/** Deletes uploads nobody claimed: everything in incoming/ from before yesterday. Returns how many. */
export async function sweepIncoming(): Promise<number> {
  if (!dbEnabled()) return 0;
  const store = serviceClient().storage.from(BUCKET);
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const { data: days } = await store.list("incoming", { limit: 100 });
  let removed = 0;
  for (const day of days ?? []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day.name) || day.name >= cutoff) continue;
    const { data: batches } = await store.list(`incoming/${day.name}`, { limit: 1000 });
    for (const batch of batches ?? []) {
      const prefix = `incoming/${day.name}/${batch.name}`;
      const { data: files } = await store.list(prefix, { limit: 100 });
      const paths = (files ?? []).map((f) => `${prefix}/${f.name}`);
      if (paths.length) {
        await store.remove(paths);
        removed += paths.length;
      }
    }
  }
  return removed;
}
