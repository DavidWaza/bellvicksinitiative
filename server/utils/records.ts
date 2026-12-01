import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../app/shared/database.types";

/**
 * Phase 1, "records first" (docs/backend-architecture.md §7): everything the public site receives
 * is saved to Postgres, and files to the PRIVATE storage bucket, with the service role.
 *
 * These helpers NEVER throw into a visitor's request: a database problem is logged and the caller
 * carries on (the email still goes), so the site can't break because of the database. When the
 * database isn't configured (`dbEnabled()` false) they do nothing.
 */

type Tables = Database["public"]["Tables"];
type TableName = keyof Tables;

/**
 * The generic helpers below build queries for ANY table, which the library's per-table generics
 * can't express; they use the untyped client internally. Their own signatures are fully typed,
 * so every caller is still checked against the real schema.
 */
const untyped = () => serviceClient() as unknown as SupabaseClient;

const log = (what: string, e: unknown) =>
  // oxlint-disable-next-line no-console
  console.error(`[records] ${what}:`, (e as { message?: string })?.message ?? e);

/** Inserts one row; returns its `id` (as text), or null if it couldn't be saved. */
export async function saveRecord<T extends TableName>(
  table: T,
  row: Tables[T]["Insert"],
): Promise<string | null> {
  if (!dbEnabled()) return null;
  try {
    const { data, error } = await serviceClient()
      .from(table)
      .insert(row as never)
      .select("*")
      .single();
    if (error) throw error;
    const id = (data as { id?: string | number } | null)?.id;
    return id === undefined ? null : String(id);
  } catch (e) {
    log(`save ${table}`, e);
    return null;
  }
}

/**
 * Inserts several rows (e.g. order lines); returns their ids in order, or [] on failure.
 * CAREFUL: a bulk insert sends NULL for any column one row omits (not the column's default), so
 * give every row the same keys.
 */
export async function saveRecords<T extends TableName>(
  table: T,
  rows: Tables[T]["Insert"][],
): Promise<string[]> {
  if (!dbEnabled() || !rows.length) return [];
  try {
    const { data, error } = await serviceClient()
      .from(table)
      .insert(rows as never)
      .select("*");
    if (error) throw error;
    return ((data ?? []) as { id?: string | number }[]).map((r) => String(r.id));
  } catch (e) {
    log(`save ${table} (${rows.length})`, e);
    return [];
  }
}

/** Updates rows matching `match`; true on success. */
export async function updateRecord<T extends TableName>(
  table: T,
  match: Partial<Tables[T]["Row"]>,
  change: Tables[T]["Update"],
): Promise<boolean> {
  if (!dbEnabled()) return false;
  try {
    let q = untyped().from(String(table)).update(change);
    for (const [k, v] of Object.entries(match)) q = q.eq(k, v);
    const { error } = await q;
    if (error) throw error;
    return true;
  } catch (e) {
    log(`update ${table}`, e);
    return false;
  }
}

/** Reads one row by a unique column, or null. */
export async function findRecord<T extends TableName>(
  table: T,
  column: keyof Tables[T]["Row"] & string,
  value: string,
): Promise<Tables[T]["Row"] | null> {
  if (!dbEnabled()) return null;
  try {
    const { data, error } = await untyped()
      .from(String(table))
      .select("*")
      .eq(String(column), value)
      .maybeSingle();
    if (error) throw error;
    return (data as Tables[T]["Row"] | null) ?? null;
  } catch (e) {
    log(`find ${table}`, e);
    return null;
  }
}

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

/**
 * Stores a file in the PRIVATE bucket and returns its path, or null. The path's first folder
 * decides which staff may read it (storage policies): orders/, storybook/, item-donations/,
 * sponsorship/. Names are made safe here; nothing from the visitor is trusted.
 */
export async function savePrivateFile(
  folder: "orders" | "storybook" | "item-donations" | "sponsorship",
  owner: string,
  name: string,
  data: Buffer,
  contentType: string,
): Promise<string | null> {
  if (!dbEnabled() || !EXT[contentType]) return null;
  const safe = (s: string) =>
    s
      .normalize("NFKD")
      .replace(/[^\w.-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "file";
  const month = new Date().toISOString().slice(0, 7);
  const path = `${folder}/${month}/${safe(owner)}/${safe(name)}.${EXT[contentType]}`;
  try {
    const { error } = await serviceClient()
      .storage.from("private-uploads")
      .upload(path, data, { contentType, upsert: true });
    if (error) throw error;
    return path;
  } catch (e) {
    log(`upload ${folder}`, e);
    return null;
  }
}

/**
 * Records a Paystack webhook once. Returns true the FIRST time this (event, reference) is seen,
 * false for a repeat (Paystack retries) or when the database is off/unreachable.
 */
export async function recordPaymentEvent(
  event: string,
  reference: string,
  payload: unknown,
): Promise<boolean> {
  if (!dbEnabled()) return false;
  try {
    const { error } = await serviceClient()
      .from("payment_events")
      .insert({ event, reference, payload: payload as never });
    if (error) {
      if (error.code === "23505") return false; // already recorded
      throw error;
    }
    return true;
  } catch (e) {
    log("payment event", e);
    return false;
  }
}

/**
 * Payment confirmed (verify page or webhook, whichever comes first): pending → paid, ONCE. The
 * update only matches a pending/abandoned order, so when both arrive together only one wins and
 * the timeline gets one "paid" entry. Shop orders also commit their reserved stock.
 */
export async function markOrderPaid(
  reference: string,
  paystackId?: string | number,
): Promise<void> {
  if (!dbEnabled()) return;
  try {
    const { data, error } = await serviceClient()
      .from("orders")
      .update({
        status: "paid",
        paid_at: new Date().toISOString(),
        paystack_id: paystackId === undefined ? null : String(paystackId),
      })
      .eq("reference", reference)
      .in("status", ["pending", "abandoned"])
      .select("id, kind");
    if (error) throw error;
    const order = data?.[0];
    if (!order) return; // already paid (or not ours)
    await saveRecord("order_events", {
      order_id: order.id,
      type: "paid",
      note: "Confirmed with Paystack",
    });
    if (order.kind === "shop") {
      const { error: stockError } = await serviceClient().rpc("commit_order_stock", {
        p_order: order.id,
      });
      if (stockError) throw stockError;
    }
  } catch (e) {
    log(`mark order paid ${reference}`, e);
  }
}

/**
 * Reserves stock for every product line of a pending order, all or nothing
 * (supabase/migrations/…700_shop.sql). False when something ran out or the database failed.
 */
export async function reserveOrderStock(orderId: string): Promise<boolean> {
  try {
    const { data, error } = await serviceClient().rpc("reserve_order_stock", { p_order: orderId });
    if (error) throw error;
    return data === true;
  } catch (e) {
    log(`reserve stock ${orderId}`, e);
    return false;
  }
}

/** An order that never reached Paystack (nothing reserved): removed, lines and all. */
export async function deleteUnstartedOrder(orderId: string): Promise<void> {
  try {
    const { error } = await serviceClient()
      .from("orders")
      .delete()
      .eq("id", orderId)
      .eq("status", "pending");
    if (error) throw error;
  } catch (e) {
    log(`delete unstarted order ${orderId}`, e);
  }
}

/** A pending order that can't go ahead: abandoned, with its stock released. */
export async function abandonOrder(orderId: string, note: string): Promise<void> {
  try {
    const db = serviceClient();
    const { data, error } = await db
      .from("orders")
      .update({ status: "abandoned" })
      .eq("id", orderId)
      .eq("status", "pending")
      .select("id");
    if (error) throw error;
    if (!data?.length) return;
    await db.rpc("release_order_stock", { p_order: orderId });
    await saveRecord("order_events", { order_id: orderId, type: "abandoned", note });
  } catch (e) {
    log(`abandon order ${orderId}`, e);
  }
}

/** A one-off gift confirmed by Paystack: pending → paid, once. */
export async function markDonationPaid(
  reference: string,
  paystackId?: string | number,
): Promise<void> {
  if (!dbEnabled()) return;
  try {
    const { error } = await serviceClient()
      .from("donations")
      .update({
        status: "paid",
        paid_at: new Date().toISOString(),
        paystack_id: paystackId === undefined ? null : String(paystackId),
      })
      .eq("reference", reference)
      .in("status", ["pending", "abandoned"]);
    if (error) throw error;
  } catch (e) {
    log(`mark donation paid ${reference}`, e);
  }
}
