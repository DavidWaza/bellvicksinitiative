/**
 * Resends emails that failed (docs/backend-architecture.md §7.1): up to 20 a run, at most 5
 * attempts each, waiting longer between attempts (10 min, 30 min, 1.5 h, 4.5 h). Attachments aren't
 * stored with the log, so a retried team email says where to find the files (the admin).
 * Run by the daily job (Vercel Hobby allows one run a day) and, more often, by
 * GET /api/cron/email-retry from any outside scheduler (.github/workflows/scheduled-jobs.yml).
 */
const MAX_ATTEMPTS = 5;
const BATCH = 20;

export async function retryFailedEmails(): Promise<{ due: number; sent: number }> {
  const config = useRuntimeConfig();
  if (!dbEnabled() || !config.resendApiKey) return { due: 0, sent: 0 };

  const db = serviceClient();
  const { data: due } = await db
    .from("email_outbox")
    .select("id, to_email, subject, payload, attempts, inbox")
    .eq("status", "failed")
    .lt("attempts", MAX_ATTEMPTS)
    .lte("next_attempt_at", new Date().toISOString())
    .order("next_attempt_at")
    .limit(BATCH);

  let sent = 0;
  for (const m of due ?? []) {
    const p = (m.payload ?? {}) as {
      html?: string;
      text?: string;
      reply_to?: string | null;
      attachments?: string[];
    };
    const hadFiles = (p.attachments ?? []).length > 0;
    const note = hadFiles ? "\n\n(Resent: the attached files are in the Bellvicks admin.)" : "";
    const attempts = m.attempts + 1;
    try {
      const res = await $fetch<{ id?: string }>("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${config.resendApiKey}` },
        body: {
          from: config.emailFrom,
          to: [m.to_email],
          subject: m.subject,
          html: `${p.html ?? ""}${hadFiles ? '<p style="font-family:Arial;font-size:13px;color:#625a4c">Resent: the attached files are in the Bellvicks admin.</p>' : ""}`,
          text: `${p.text ?? ""}${note}`,
          ...(p.reply_to ? { reply_to: p.reply_to } : {}),
        },
        timeout: 30_000,
      });
      await db
        .from("email_outbox")
        .update({
          status: "sent",
          attempts,
          resend_id: res?.id ?? null,
          sent_at: new Date().toISOString(),
          last_error: null,
        })
        .eq("id", m.id);
      sent++;
    } catch (e) {
      const wait = 10 * 60_000 * 3 ** (attempts - 1); // 10 min, 30 min, 1.5 h, 4.5 h
      await db
        .from("email_outbox")
        .update({
          attempts,
          last_error: String(
            (e as { data?: { message?: string } })?.data?.message ?? (e as Error)?.message ?? e,
          ).slice(0, 500),
          next_attempt_at: new Date(Date.now() + wait).toISOString(),
        })
        .eq("id", m.id);
    }
  }
  return { due: due?.length ?? 0, sent };
}
