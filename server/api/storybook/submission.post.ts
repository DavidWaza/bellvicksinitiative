import { randomUUID } from "node:crypto";
import { writeStories } from "../../../app/features/site/storybook/domain/story-templates";
import {
  parseStoryDraft,
  STORY_QUESTIONS,
} from "../../../app/features/site/storybook/domain/storybook-types";

/**
 * POST /api/storybook/submission — emails a finished storybook questionnaire to the STORYBOOK
 * inbox (NUXT_STORYBOOK_EMAIL), with the child's photo attached so the team can illustrate and
 * print the books. Sent when the parent reaches "stories are ready", with guardian consent.
 * JSON `{ fields: { draft }, upload? }`: `draft` is checked by the shared parseStoryDraft; the
 * optional `photo` was sent straight to private storage first (server/utils/uploads.ts).
 */
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
/** The browser shrinks photos first; this is only the upper bound. */
const MAX_BYTES = 10 * 1024 * 1024;

export default defineEventHandler(async (event) => {
  // Cheap check first: a visitor over the form limit is turned away before any parsing.
  if (!(await underFormLimit(clientIp(event))))
    return apiFail("Too many submissions. Please try again later.");

  const form = await readUploadedForm(event, "storybook");
  if ("error" in form) return apiFail(form.error);
  const parts = form.parts;
  event.waitUntil(form.discard()); // filed below; the holding copy goes
  let raw: unknown = null;
  try {
    raw = JSON.parse(parts?.find((p) => p.name === "draft")?.data.toString("utf8") ?? "");
  } catch {
    /* handled below */
  }
  const draft = parseStoryDraft(raw, { requireEmail: true });
  if (!draft) return apiFail("Some details were missing.");
  const photo = parts?.find((p) => p.name === "photo" && p.data?.length);
  const photoOk = Boolean(photo?.type && EXT[photo.type] && photo.data.length <= MAX_BYTES);

  // Re-written here from the answers, so the email lists exactly the stories the parent saw.
  const books = writeStories(draft);
  const answers = STORY_QUESTIONS.filter((q) => draft.answers[q.id]).map(
    (q) => [q.prompt.replaceAll("{name}", draft.name), draft.answers[q.id]!] as [string, string],
  );

  // Records first: the questionnaire (deleted after 30 days unless it becomes an order, see
  // storybook_requests.delete_after), the child's photo in the PRIVATE bucket (storybook/…,
  // readable only by fulfilment staff).
  const requestId = randomUUID();
  const photoPath = photoOk
    ? await savePrivateFile("storybook", requestId, "child-photo", photo!.data, photo!.type!)
    : null;
  const { email: parentEmail, ...child } = draft;
  const savedId = await saveRecord("storybook_requests", {
    id: requestId,
    child_name: draft.name,
    child: child as never,
    parent_email: parentEmail,
    stories: books.map((b) => ({ id: b.id, title: b.title })) as never,
    photo_path: photoPath,
    consent: draft.guardianConsent,
  });

  try {
    await sendSiteEmail({
      related: { type: "storybook_request", id: requestId },
      inbox: "storybook",
      subject: `New storybook: ${draft.name}, age ${draft.age} (from ${draft.from})`,
      title: `New storybook for ${draft.name}`,
      replyTo: draft.email,
      fields: [
        ["Parent's email", draft.email],
        ["Child", `${draft.name}, ${draft.age}, ${draft.gender}, ${draft.eyeColour} eyes`],
        ["From (on the cover)", draft.from],
        ["Dedication", draft.dedication],
        ...answers,
        ["Stories offered", books.map((b) => `• ${b.title}`).join("\n")],
        ["Photo", photoOk ? "Attached (guardian consent given)" : "No photo received"],
        [
          "Next step",
          "The parent can now pay for the books they want; paid orders arrive separately.",
        ],
      ],
      attachments: photoOk
        ? [
            {
              filename: `${draft.name.replace(/[^\p{L}\p{N}-]+/gu, "-")}-photo.${EXT[photo!.type!]}`,
              content: photo!.data.toString("base64"),
            },
          ]
        : [],
    });
  } catch (e) {
    // oxlint-disable-next-line no-console
    console.error("[storybook email]", (e as { data?: unknown })?.data ?? e);
    if (!savedId) return apiFail("We couldn't send your storybook details just now.");
  }
  return { status: true as const, message: "", data: { received: true as const } };
});
