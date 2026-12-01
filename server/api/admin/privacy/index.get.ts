import { ERASERS, type PersonRecords } from "../../../../app/features/admin/data/domain/exports";

/**
 * GET /api/admin/privacy?email= — what the site holds for one email address (counts only), before
 * a privacy request is carried out. Owners and admins. Every lookup is in the activity log.
 */
const EMAIL = /^[^@\s,()%]+@[^@\s,()%]+\.[^@\s,()%]+$/;

export default defineEventHandler(async (event) => {
  const staff = await requireStaff(event, ERASERS);
  const email = String(getQuery(event).email ?? "")
    .trim()
    .toLowerCase()
    .slice(0, 200);
  if (!EMAIL.test(email)) return apiFail("Enter a valid email address.");
  const db = staff.db;
  const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const head = { count: "exact" as const, head: true };
  const records: PersonRecords = {
    email,
    orders: await count(db.from("orders").select("id", head).ilike("customer_email", email)),
    donations: await count(db.from("donations").select("id", head).ilike("donor_email", email)),
    forms: await count(
      db
        .from("form_submissions")
        .select("id", head)
        .or(`email.ilike.${email},payload->>email.ilike.${email}`),
    ),
    questionnaires: await count(
      db.from("storybook_requests").select("id", head).ilike("parent_email", email),
    ),
    itemOffers: await count(
      db
        .from("item_donations")
        .select("id", head)
        .or(`email.ilike.${email},payload->>email.ilike.${email}`),
    ),
    applications: await count(
      db
        .from("sponsorship_applications")
        .select("id", head)
        .or(
          `payload->>email.ilike.${email},payload->>parentEmail.ilike.${email},payload->>schoolEmail.ilike.${email}`,
        ),
    ),
    newsletter: await count(
      db.from("newsletter_subscribers").select("id", head).ilike("email", email),
    ),
    emails: await count(db.from("email_outbox").select("id", head).ilike("to_email", email)),
  };
  await audit(event, staff, "privacy.lookup", "person", hashEmail(email), null, null);
  return adminOk(records);
});
