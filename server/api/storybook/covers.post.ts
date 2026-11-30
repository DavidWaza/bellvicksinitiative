import { writeStories } from "../../../app/features/site/storybook/domain/story-templates";
import { buildCoverPrompt } from "../../../app/features/site/storybook/domain/cover-prompts";
import { parseStoryDraft } from "../../../app/features/site/storybook/domain/storybook-types";

/**
 * POST /api/storybook/covers — illustrates the three personalised covers for one child.
 *
 * multipart/form-data: `photo` (JPG/PNG/WebP; the browser shrinks it first) + `draft` (JSON of the
 * questionnaire, checked by the shared parseStoryDraft). The stories are re-written HERE from the
 * answers (never trusted from the browser), then each cover is drawn by OpenAI's GPT Image model,
 * with the child's photo as the likeness reference. Nothing is stored: the photo goes to OpenAI
 * and is discarded.
 *
 * Off until NUXT_OPENAI_API_KEY is set. Spending guards: per-visitor and site-wide daily limits
 * in the shared store (kv.ts), so they hold across every Vercel instance.
 */

type CoverResult = { id: string; coverUrl: string };
const fail = (message: string) => ({ status: false as const, message, data: null });

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);
/** Vercel functions accept at most 4.5 MB per request; the browser shrinks photos first. */
const MAX_BYTES = 4 * 1024 * 1024;

/**
 * Daily spending guard. The visitor's own count is checked FIRST: a visitor already over their
 * limit must not use up the site-wide budget (one abusive visitor could otherwise block everyone).
 */
async function allow(ip: string, perIp: number, perDay: number): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  if ((await kvIncr(`limit:covers:${day}:${ip}`, 86_400)) > perIp) return false;
  return (await kvIncr(`limit:covers:${day}:all`, 86_400)) <= perDay;
}

async function drawCover(
  apiKey: string,
  model: string,
  photo: { data: Buffer; type: string; filename?: string },
  prompt: string,
): Promise<string> {
  const form = new FormData();
  form.append("model", model);
  form.append("prompt", prompt);
  form.append(
    "image[]",
    new Blob([new Uint8Array(photo.data)], { type: photo.type }),
    photo.filename || "child.jpg",
  );
  form.append("size", "1024x1536"); // portrait, 2:3 — cropped to 3:4 on the card
  form.append("quality", "high");
  form.append("output_format", "jpeg");
  form.append("output_compression", "85");
  form.append("n", "1");

  const res = await $fetch<{ data: { b64_json: string }[] }>(
    "https://api.openai.com/v1/images/edits",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      timeout: 180_000,
    },
  );
  const b64 = res.data?.[0]?.b64_json;
  if (!b64) throw new Error("No image returned");
  return `data:image/jpeg;base64,${b64}`;
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event);
  if (!config.openaiApiKey)
    return fail("Illustrated covers aren't switched on yet. Your drawn covers are ready below.");

  const parts = await readMultipartFormData(event);
  const photo = parts?.find((p) => p.name === "photo" && p.data?.length);
  let raw: unknown = null;
  try {
    raw = JSON.parse(parts?.find((p) => p.name === "draft")?.data.toString("utf8") ?? "");
  } catch {
    /* handled below */
  }
  const draft = parseStoryDraft(raw, { requireEmail: false });
  if (!photo || !photo.type || !ALLOWED.has(photo.type) || photo.data.length > MAX_BYTES)
    return fail("Please use a JPG, PNG or WebP photo.");
  if (!draft) return fail("Some details were missing. Please go back and check the form.");

  // Only valid requests count towards the daily limits.
  const ip = clientIp(event);
  const limits = await readSettingsSafe();
  if (
    !(await allow(
      ip,
      Number(limits["storybook.covers_per_visitor"]),
      Number(limits["storybook.covers_per_day"]),
    ))
  )
    return fail(
      "We've reached today's limit for illustrated covers. Your drawn covers are ready below; please try again tomorrow.",
    );

  const books = writeStories(draft);
  const settled = await Promise.allSettled(
    books.map(async ({ id, title, scene }) => ({
      id,
      coverUrl: await drawCover(
        String(config.openaiApiKey),
        String(config.openaiImageModel),
        { data: photo.data, type: photo.type!, filename: photo.filename },
        buildCoverPrompt(draft, { title, scene }),
      ),
    })),
  );

  const covers = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  // Server log only (never shown to visitors): why a cover failed.
  for (const r of settled)
    // oxlint-disable-next-line no-console
    if (r.status === "rejected") console.error("[storybook covers]", r.reason?.data ?? r.reason);
  if (!covers.length)
    return fail("We couldn't illustrate the covers just now. Your drawn covers are ready below.");

  return { status: true as const, message: "", data: covers satisfies CoverResult[] };
});
