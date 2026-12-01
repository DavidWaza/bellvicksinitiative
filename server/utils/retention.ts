/**
 * Retention (docs/backend-architecture.md §5): personal files are deleted when they're no longer
 * needed. Run daily by /api/cron/daily, as the service role (no staff member involved).
 *
 *   Children's photos and covers on an order   90 days after it was delivered or given
 *                                              (30 days after an unpaid / cancelled / refunded one)
 *   Storybook questionnaire photos             when the request's delete_after passes (30 days)
 *   Photos from a DECLINED item offer          30 days after it was declined
 *
 * The record stays (marked "deleted" for order files; the questionnaire keeps its text). Back to
 * School documents are kept until Bellvicks decides their records policy.
 */
const DAY = 24 * 60 * 60 * 1000;
const AFTER_DELIVERY_DAYS = 90;
const UNPAID_DAYS = 30;
const DECLINED_OFFER_DAYS = 30;
const BATCH = 500;

export interface RetentionResult {
  orderFiles: number;
  questionnairePhotos: number;
  offerFiles: number;
}

export async function runRetention(now = Date.now()): Promise<RetentionResult> {
  const result: RetentionResult = { orderFiles: 0, questionnairePhotos: 0, offerFiles: 0 };
  if (!dbEnabled()) return result;
  const db = serviceClient();
  const bucket = db.storage.from("private-uploads");
  const iso = (days: number) => new Date(now - days * DAY).toISOString();

  // 1. Orders: delivered/given more than 90 days ago, or unpaid/cancelled/refunded for 30.
  const [{ data: delivered }, { data: closed }] = await Promise.all([
    db
      .from("order_events")
      .select("order_id")
      .in("type", ["delivered", "given"])
      .lt("at", iso(AFTER_DELIVERY_DAYS))
      .limit(BATCH),
    db
      .from("orders")
      .select("id")
      .in("status", ["abandoned", "cancelled", "refunded"])
      .lt("updated_at", iso(UNPAID_DAYS))
      .limit(BATCH),
  ]);
  const orderIds = [
    ...new Set([...(delivered ?? []).map((e) => e.order_id), ...(closed ?? []).map((o) => o.id)]),
  ];
  if (orderIds.length) {
    const { data: files } = await db
      .from("order_files")
      .select("id, order_id, storage_path")
      .in("order_id", orderIds)
      .is("deleted_at", null)
      .limit(BATCH);
    if (files?.length) {
      await bucket.remove(files.map((f) => f.storage_path));
      await db
        .from("order_files")
        .update({ deleted_at: new Date(now).toISOString() })
        .in(
          "id",
          files.map((f) => f.id),
        );
      const perOrder = [...new Set(files.map((f) => f.order_id))];
      await db.from("order_events").insert(
        perOrder.map((order_id) => ({
          order_id,
          type: "files_deleted",
          note: "Photos and covers deleted (retention)",
        })),
      );
      result.orderFiles = files.length;
    }
  }

  // 2. Storybook questionnaires past their delete_after date.
  const { data: requests } = await db
    .from("storybook_requests")
    .select("id, photo_path")
    .lt("delete_after", new Date(now).toISOString())
    .not("photo_path", "is", null)
    .limit(BATCH);
  if (requests?.length) {
    await bucket.remove(requests.map((r) => r.photo_path!));
    await db
      .from("storybook_requests")
      .update({ photo_path: null })
      .in(
        "id",
        requests.map((r) => r.id),
      );
    result.questionnairePhotos = requests.length;
  }

  // 3. Declined item offers: their photos and receipts.
  const { data: offers } = await db
    .from("item_donations")
    .select("id, item_donation_files(id, storage_path)")
    .eq("status", "declined")
    .lt("updated_at", iso(DECLINED_OFFER_DAYS))
    .limit(BATCH);
  const offerFiles = (offers ?? []).flatMap((o) => o.item_donation_files);
  if (offerFiles.length) {
    await bucket.remove(offerFiles.map((f) => f.storage_path));
    await db
      .from("item_donation_files")
      .delete()
      .in(
        "id",
        offerFiles.map((f) => f.id),
      );
    result.offerFiles = offerFiles.length;
  }
  return result;
}
