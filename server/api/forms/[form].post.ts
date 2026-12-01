import { randomBytes } from "node:crypto";
import { object, string, type AnyObjectSchema } from "yup";
import { VOLUNTEER_INTERESTS } from "../../../app/features/site/home/domain/home-types";
import {
  contactSchema,
  CONTACT_TOPICS,
} from "../../../app/features/site/contact/domain/contact-types";
import {
  AVAILABILITY_OPTIONS,
  mentorSchema,
  partnerSchema,
  PARTNER_KINDS,
  PARTNERSHIP_TYPES,
  volunteerSchema,
  VOLUNTEER_ROLES,
} from "../../../app/features/site/involved/domain/involved-forms";
import { pledgeSchema } from "../../../app/features/site/donate/domain/donate-types";
import { newsletterSchema } from "../../../app/features/site/newsletter/domain/newsletter-types";

/**
 * POST /api/forms/:form — emails a website form to its inbox: volunteer, mentor, partner,
 * donations (pledges) or contact (NUXT_CONTACT_EMAIL, also the fallback for any unset inbox).
 * Forms: contact, volunteer, mentor, partner, pledge, newsletter, interest (homepage sheet). Each is validated here with the
 * same schema the browser uses (never trust the browser). Storybook emails go to the storybook
 * inbox instead (server/api/storybook/*).
 */
const label = (options: { value: string; label: string }[], value: unknown) =>
  options.find((o) => o.value === value)?.label ?? String(value ?? "");

type Builder = (v: Record<string, unknown>) => Omit<SiteEmail, "inbox">;

/** Which inbox each form goes to (server/utils/email.ts; unset inboxes fall back to contact). */
type Route = Inbox | ((v: Record<string, unknown>) => Inbox);

/** Homepage sign-up: sent to the inbox for what the visitor chose. */
const INTEREST_INBOX: Record<string, Inbox> = {
  Volunteer: "volunteer",
  "Become a mentor": "mentor",
  "Partner with us": "partner",
};

const FORMS: Record<string, { schema: AnyObjectSchema; inbox: Route; email: Builder }> = {
  contact: {
    schema: contactSchema,
    inbox: "contact",
    email: (v) => ({
      subject: `Contact form: ${label(CONTACT_TOPICS, v.topic)} from ${v.name}`,
      title: "New message from the contact form",
      replyTo: String(v.email),
      fields: [
        ["Name", String(v.name)],
        ["Email", String(v.email)],
        ["Topic", label(CONTACT_TOPICS, v.topic)],
        ["Message", String(v.message)],
      ],
    }),
  },
  volunteer: {
    schema: volunteerSchema,
    inbox: "volunteer",
    email: (v) => ({
      subject: `Volunteer application from ${v.name}${v.newsletter ? " (+ newsletter)" : ""}`,
      title: "New volunteer application",
      replyTo: String(v.email),
      fields: [
        ["Name", String(v.name)],
        ["Email", String(v.email)],
        ["Phone", v.phone as string],
        ["Location", v.location as string],
        ["Volunteering as", label(VOLUNTEER_ROLES, v.role)],
        ["Availability", label(AVAILABILITY_OPTIONS, v.availability)],
        ["Skills", v.skills as string],
        ["Newsletter", v.newsletter ? "Yes, subscribe them to the newsletter" : "No"],
      ],
    }),
  },
  mentor: {
    schema: mentorSchema,
    inbox: "mentor",
    email: (v) => ({
      subject: `Mentor application from ${v.name}`,
      title: "New mentor application",
      replyTo: String(v.email),
      fields: Object.entries(v).map(([k, val]) => [titleCaseKey(k), val as string]),
    }),
  },
  partner: {
    schema: partnerSchema,
    inbox: "partner",
    email: (v) => ({
      subject:
        v.partnerKind === "individual"
          ? `Partnership enquiry (Individual): ${v.title} ${v.name}`
          : `Partnership enquiry (${label(PARTNER_KINDS, v.partnerKind)}): ${v.organisation}`,
      title: "New partnership enquiry",
      replyTo: String(v.email),
      fields: [
        ["Partnering as", label(PARTNER_KINDS, v.partnerKind)],
        ...(v.partnerKind === "individual"
          ? [["Name", `${v.title} ${v.name}`] as [string, string]]
          : [
              [`${label(PARTNER_KINDS, v.partnerKind)} name`, String(v.organisation)] as [
                string,
                string,
              ],
              ["Contact person", String(v.name)] as [string, string],
              ["Their role", v.jobTitle as string] as [string, string],
            ]),
        ["Email", String(v.email)],
        ["Phone", v.phone as string],
        ["Type of partnership", label(PARTNERSHIP_TYPES, v.partnershipType)],
        ["Message", v.message as string],
      ],
    }),
  },
  pledge: {
    schema: pledgeSchema,
    inbox: "donations",
    email: (v) => ({
      subject: `Donation pledge from ${v.name}`,
      title: "New donation pledge (no payment taken)",
      replyTo: String(v.email),
      fields: [
        ["Name", String(v.name)],
        ["Email", String(v.email)],
        ["Cause", String(v.targetLabel ?? "")],
        ["Amount", `${v.currency} ${Number(v.amount).toLocaleString("en-NG")}`],
        ["Frequency", v.frequency === "monthly" ? "Monthly" : "One-off"],
        ["Additional information", v.message as string],
      ],
    }),
  },
  // The homepage "Join our volunteer network" sheet.
  interest: {
    inbox: (v) => INTEREST_INBOX[String(v.interest)] ?? "contact",
    schema: object({
      name: string().trim().required("Please tell us your name.").max(80),
      email: string()
        .trim()
        .email("Enter a valid email address.")
        .required("Please enter your email."),
      phone: string().trim().max(20).default(""),
      interest: string()
        .oneOf([...VOLUNTEER_INTERESTS])
        .required("Choose how you'd like to help."),
    }),
    email: (v) => ({
      subject: `Get involved: ${v.interest} (${v.name})`,
      title: "New sign-up from the homepage",
      replyTo: String(v.email),
      fields: [
        ["Name", String(v.name)],
        ["Email", String(v.email)],
        ["Phone", v.phone as string],
        ["Interested in", String(v.interest)],
      ],
    }),
  },
  newsletter: {
    schema: newsletterSchema,
    inbox: "contact",
    email: (v) => ({
      subject: `Newsletter sign-up: ${v.email}`,
      title: "New newsletter subscriber",
      replyTo: String(v.email),
      fields: [["Email", String(v.email)]],
    }),
  },
};

/** "partnershipType" → "Partnership type". */
function titleCaseKey(key: string) {
  const words = key.replace(/([A-Z])/g, " $1").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Records first (Phase 1): pledges → `donations` (status "pledged"), newsletter → the subscriber
 * list, everything else → `form_submissions`. Returns what the email log should link to.
 */
async function record(
  key: string,
  inbox: Inbox,
  v: Record<string, unknown>,
): Promise<{ saved: boolean; related: { type: string; id: string } }> {
  const email = String(v.email ?? "")
    .trim()
    .toLowerCase();
  if (key === "pledge") {
    const reference =
      `BVDP-${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`.toUpperCase();
    const id = await saveRecord("donations", {
      reference,
      kind: v.frequency === "monthly" ? "monthly_pledge" : "pledge",
      status: "pledged",
      amount_minor: Math.round(Number(v.amount) * 100),
      currency: String(v.currency),
      target: String(v.target ?? "greatest-need"),
      donor_name: String(v.name ?? ""),
      donor_email: email,
      message: String(v.message ?? ""),
    });
    return { saved: Boolean(id), related: { type: "donation", id: reference } };
  }
  if (key === "newsletter") {
    const existing = await findRecord("newsletter_subscribers", "email", email);
    const ok = existing
      ? await updateRecord("newsletter_subscribers", { id: existing.id }, { status: "subscribed" })
      : Boolean(await saveRecord("newsletter_subscribers", { email, source: "website" }));
    return { saved: ok, related: { type: "newsletter", id: email } };
  }
  const id = await saveRecord("form_submissions", {
    form: key,
    inbox,
    name: String(v.name ?? v.fullName ?? ""),
    email,
    payload: v as never,
  });
  return { saved: Boolean(id), related: { type: "form", id: id ?? key } };
}

export default defineEventHandler(async (event) => {
  const key = getRouterParam(event, "form") ?? "";
  const form = FORMS[key];
  if (!form) return apiFail("Unknown form.");

  let values: Record<string, unknown>;
  try {
    values = await form.schema.validate(await readBody(event), { stripUnknown: true });
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check the form.");
  }

  const ip = clientIp(event);
  if (!(await underFormLimit(ip)))
    return apiFail("You've sent several forms in a short time. Please try again in an hour.");

  // A pledge's cause must be one the site shows (causes live in the database).
  if (key === "pledge") {
    values.target = await knownTarget(values.target);
    values.targetLabel = await targetLabel(String(values.target));
  }

  const inbox = typeof form.inbox === "function" ? form.inbox(values) : form.inbox;
  const { saved, related } = await record(key, inbox, values);
  try {
    await sendSiteEmail({ inbox, ...form.email(values), related });
  } catch (e) {
    // oxlint-disable-next-line no-console
    console.error("[form email]", key, (e as { data?: unknown })?.data ?? e);
    // Saved in the database: the team will see it in the admin, and the failed email is logged
    // for a retry. Only when NEITHER worked has the visitor's message really been lost.
    if (!saved)
      return apiFail(
        "We couldn't send this just now. Please try again, or email us at info@bellvicksinitiative.org.",
      );
  }
  return { status: true as const, message: "", data: { received: true as const } };
});
