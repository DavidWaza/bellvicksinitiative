/**
 * Sends site emails through Resend (https://resend.com), from the verified bellvicksinitiative.org
 * domain. Where each email goes is a setting, never a hard-coded address:
 *   - NUXT_STORYBOOK_EMAIL: storybook questionnaires and paid storybook orders
 *   - NUXT_VOLUNTEER_EMAIL: volunteer applications (and homepage sign-ups choosing "Volunteer")
 *   - NUXT_MENTOR_EMAIL:    mentor applications (and sign-ups choosing "Become a mentor")
 *   - NUXT_PARTNER_EMAIL:   partnership enquiries (and sign-ups choosing "Partner with us")
 *   - NUXT_DONATIONS_EMAIL: donations (pledges, paid gifts), Giving Shop item donations and
 *                           Back to School sponsor applications
 *   - NUXT_SHOP_EMAIL:      Giving Shop orders (falls back to NUXT_DONATIONS_EMAIL)
 *   - NUXT_CONTACT_EMAIL:   everything else (contact, newsletter, Back to School recipient
 *                           applications, "Not sure yet" sign-ups), and the fallback for any
 *                           of the inboxes above that isn't set
 * Off until NUXT_RESEND_API_KEY is set.
 */

export type Inbox =
  | "storybook"
  | "volunteer"
  | "mentor"
  | "partner"
  | "donations"
  | "shop"
  | "contact";

export interface EmailAttachment {
  filename: string;
  /** Base64 file content. */
  content: string;
}

export interface SiteEmail {
  inbox: Inbox;
  subject: string;
  /** Heading inside the email. */
  title: string;
  /**
   * Rows of the details table, in order. Empty values are left out. A row marked "heading"
   * starts a new section (long forms such as the Back to School applications).
   */
  fields: (
    | [label: string, value: string | number | undefined | null]
    | [label: string, value: string, kind: "heading"]
  )[];
  /** Lets Bellvicks answer the visitor with a plain "Reply". */
  replyTo?: string;
  attachments?: EmailAttachment[];
  /** What this email is about, for the email log (e.g. { type: "order", id: "BVSB-…" }). */
  related?: EmailRelated;
}

export interface EmailRelated {
  type: string;
  id: string;
}

/**
 * The email log (`email_outbox`, docs/backend-architecture.md §7.1): every send is recorded as
 * sent (with Resend's id) or failed (with the reason), so staff can see it in the admin and a
 * retry job can resend failures. Attachments are logged by name only (files live elsewhere).
 * Never throws: logging must not break sending.
 */
async function logEmail(entry: {
  inbox: Inbox | null;
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
  related?: EmailRelated;
  resendId?: string;
  error?: unknown;
}) {
  const failed = entry.error !== undefined;
  await saveRecord("email_outbox", {
    inbox: entry.inbox,
    to_email: entry.to,
    subject: entry.subject,
    payload: {
      html: entry.html,
      text: entry.text,
      reply_to: entry.replyTo ?? null,
      attachments: (entry.attachments ?? []).map((a) => a.filename),
    },
    status: failed ? "failed" : "sent",
    attempts: 1,
    last_error: failed
      ? String(
          (entry.error as { data?: { message?: string }; message?: string })?.data?.message ??
            (entry.error as { message?: string })?.message ??
            entry.error,
        ).slice(0, 500)
      : null,
    resend_id: entry.resendId ?? null,
    related_type: entry.related?.type ?? null,
    related_id: entry.related?.id ?? null,
    sent_at: failed ? null : new Date().toISOString(),
    next_attempt_at: new Date(Date.now() + 10 * 60_000).toISOString(),
  });
}

const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

/**
 * Header hygiene for everything we send. Visitors type parts of the subject (names) and the
 * reply-to address, so: one line only, no control characters, sensible lengths, and a reply-to
 * that is a plain email address or nothing.
 */
const oneLine = (s: string, max: number) =>
  // oxlint-disable-next-line no-control-regex -- stripping control characters on purpose
  s
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
const safeReplyTo = (s?: string) => {
  const v = (s ?? "").trim();
  return v.length <= 254 && /^[^\s@<>",;:]+@[^\s@<>",;:]+\.[^\s@<>",;:]+$/.test(v) ? v : undefined;
};
const safeAttachments = (list?: EmailAttachment[]) =>
  list?.map((a) => ({
    ...a,
    filename: oneLine(a.filename, 120).replace(/[\\/:*?"<>|]+/g, "-") || "attachment",
  }));

function render(email: SiteEmail) {
  const rows = email.fields.filter(
    (row) =>
      row[2] === "heading" ||
      (row[1] !== undefined && row[1] !== null && String(row[1]).trim() !== ""),
  );
  const html = `<!doctype html><html><body style="margin:0;background:#fffbf5;font-family:Arial,Helvetica,sans-serif;color:#1d1a15">
<div style="max-width:640px;margin:0 auto;padding:24px">
  <p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#625a4c">Bellvicks Initiative website</p>
  <h1 style="margin:0 0 20px;font-size:22px;color:#0f3526">${escape(email.title)}</h1>
  <table role="presentation" style="width:100%;border-collapse:collapse;background:#ffffff;border-radius:12px">
    ${rows
      .map(([label, value, kind]) =>
        kind === "heading"
          ? `<tr><td colspan="2" style="padding:18px 14px 8px;background:#e3f1e8;font-weight:bold;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#0f3526">${escape(label)}</td></tr>`
          : `<tr>
      <td style="padding:10px 14px;border-bottom:1px solid #ece3d6;vertical-align:top;width:34%;font-weight:bold;font-size:14px">${escape(label)}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #ece3d6;font-size:14px;white-space:pre-wrap">${escape(String(value))}</td>
    </tr>`,
      )
      .join("")}
  </table>
  ${email.replyTo ? `<p style="margin:16px 0 0;font-size:13px;color:#625a4c">Reply to this email to answer ${escape(email.replyTo)} directly.</p>` : ""}
</div></body></html>`;
  const text = `${email.title}\n\n${rows
    .map(([l, v, kind]) => (kind === "heading" ? `\n== ${l} ==` : `${l}: ${v}`))
    .join("\n")}\n`;
  return { html, text };
}

/** Sends one email. Throws on failure, so callers can answer with a failure envelope. */
export async function sendSiteEmail(email: SiteEmail): Promise<void> {
  const config = useRuntimeConfig();
  // Admin → Settings decides, then the Vercel addresses (server/utils/site-settings.ts).
  const to = await inboxAddress(email.inbox);
  if (!config.resendApiKey || !to) throw new Error("Email isn't set up");

  const { html, text } = render(email);
  const replyTo = safeReplyTo(email.replyTo);
  const attachments = safeAttachments(email.attachments);
  const subject = oneLine(email.subject, 250);
  const log = {
    inbox: email.inbox,
    to,
    subject,
    html,
    text,
    replyTo,
    attachments,
    related: email.related,
  };
  try {
    const res = await $fetch<{ id?: string }>("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.resendApiKey}` },
      body: {
        from: config.emailFrom,
        to: [to],
        subject,
        html,
        text,
        ...(replyTo ? { reply_to: replyTo } : {}),
        ...(attachments?.length ? { attachments } : {}),
      },
      timeout: 30_000,
    });
    await logEmail({ ...log, resendId: res?.id });
  } catch (e) {
    await logEmail({ ...log, error: e });
    throw e;
  }
}

/**
 * Sends an email to a CUSTOMER (not one of our inboxes), e.g. a payment receipt. The caller builds
 * the HTML; replies go to `replyTo` (one of our inboxes). Throws on failure.
 */
export async function sendCustomerEmail(email: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  related?: EmailRelated;
}): Promise<void> {
  const config = useRuntimeConfig();
  const to = safeReplyTo(email.to); // same check: a plain email address
  if (!config.resendApiKey || !to) throw new Error("Email isn't set up, or no valid address");
  const replyTo = safeReplyTo(email.replyTo);
  const subject = oneLine(email.subject, 250);
  const log = {
    inbox: null,
    to,
    subject,
    html: email.html,
    text: email.text,
    replyTo,
    related: email.related,
  };
  try {
    const res = await $fetch<{ id?: string }>("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.resendApiKey}` },
      body: {
        from: config.emailFrom,
        to: [to],
        subject,
        html: email.html,
        text: email.text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      },
      timeout: 30_000,
    });
    await logEmail({ ...log, resendId: res?.id });
  } catch (e) {
    await logEmail({ ...log, error: e });
    throw e;
  }
}

export const escapeHtml = escape;

/** Spam guard: at most `perHour` form emails per visitor per hour (shared store, see kv.ts). */
export async function underFormLimit(ip: string, perHour = 10): Promise<boolean> {
  const hour = Math.floor(Date.now() / 3_600_000);
  return (await kvIncr(`limit:form:${ip}:${hour}`, 3600)) <= perHour;
}
