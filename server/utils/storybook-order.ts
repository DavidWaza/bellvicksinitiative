/**
 * Paid storybook orders: everything needed to email the storybook team ONE complete order.
 *
 * Paystack carries the order as metadata (books, each child's form details, delivery, totals). The
 * children's photos and the covers are filed in private storage at checkout (order_files); the
 * order email attaches them from there. The email is sent by whichever comes first, the customer's
 * return to /checkout/complete or Paystack's webhook, and only once.
 */

interface PaystackChild {
  name?: string;
  age?: number;
  gender?: string;
  eyeColour?: string;
  from?: string;
  dedication?: string;
  answers?: Record<string, string>;
}

export interface PaystackTransaction {
  status: string;
  amount: number;
  currency: string;
  reference: string;
  customer?: { email?: string };
  metadata?: {
    order?: {
      totals?: {
        books: number;
        subtotal: number;
        colouringBooks?: number;
        colouringSubtotal?: number;
        delivery: number;
        total: number;
      };
      items?: {
        bookId?: string;
        title: string;
        quantity: number;
        colouring?: boolean;
        inspiredBy?: string[];
        hasPhoto?: boolean;
        hasCover?: boolean;
        child?: PaystackChild;
      }[];
      customer?: Record<string, string | undefined>;
    };
  };
}

/** Calls the Paystack API with the secret key. NUXT_PAYSTACK_API_BASE exists only for testing. */
export function paystackApi<T>(
  path: string,
  options: { method?: "GET" | "POST"; body?: object } = {},
) {
  const config = useRuntimeConfig();
  return $fetch<T>(`${config.paystackApiBase}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${config.paystackSecretKey}` },
    timeout: 30_000,
  });
}

/** A paid transaction is only trusted if Paystack says success AND the amount is ours. */
export function isGenuinePayment(tx: PaystackTransaction | undefined): tx is PaystackTransaction {
  const expected = Math.round((tx?.metadata?.order?.totals?.total ?? -1) * 100);
  return Boolean(tx && tx.status === "success" && tx.currency === "NGN" && tx.amount === expected);
}

// ---------------------------------------------------------------------------------------------
// The order's photos and covers, filed in private storage at checkout (order_files).

const DAY_SECONDS = 24 * 60 * 60;
type Attachment = { filename: string; content: string };

/** Each child's photo, and each book's cover by its position in the order (from "cover-<n>"). */
async function orderFiles(
  reference: string,
): Promise<{ photos: Attachment[]; covers: Map<number, Attachment> }> {
  const result = { photos: [] as Attachment[], covers: new Map<number, Attachment>() };
  if (!dbEnabled()) return result;
  const db = serviceClient();
  const { data: order } = await db
    .from("orders")
    .select("order_files(kind, storage_path, deleted_at)")
    .eq("reference", reference)
    .maybeSingle();
  const files = (order?.order_files ?? []).filter((f) => !f.deleted_at);
  await Promise.all(
    files.map(async (f) => {
      const { data: blob } = await db.storage.from("private-uploads").download(f.storage_path);
      if (!blob) return;
      const name = f.storage_path.split("/").pop() ?? "file.jpg";
      const content = Buffer.from(await blob.arrayBuffer()).toString("base64");
      if (f.kind === "child_photo")
        result.photos.push({ filename: `${reference}-${name}`, content });
      const n = f.kind === "cover" ? Number(name.match(/^cover-(\d+)\./)?.[1]) - 1 : -1;
      if (n >= 0) result.covers.set(n, { filename: `${reference}-${name}`, content });
    }),
  );
  return result;
}

const fileSafe = (s: string) => s.replace(/[^\p{L}\p{N}-]+/gu, "-").replace(/^-+|-+$/g, "");

// ---------------------------------------------------------------------------------------------
// The order email.

const ANSWER_LABELS: Record<string, string> = {
  activities: "Favourite activities",
  funny: "Something funny they do",
  food: "Favourite food",
  place: "Favourite place",
  other: "Other details",
};
const naira = (n: number | undefined) => `₦${Number(n ?? 0).toLocaleString("en-NG")}`;

export async function emailPaidOrder(tx: PaystackTransaction): Promise<void> {
  // One email per order, even when the confirmation page and Paystack's webhook arrive together
  // in different Vercel instances: only the caller that sets this marker first sends.
  const marker = `order:emailed:${tx.reference}`;
  if (!(await kvSetIfAbsent(marker, 30 * DAY_SECONDS))) return;

  const order = tx.metadata?.order;
  const c = order?.customer ?? {};
  const t = order?.totals;
  const items = order?.items ?? [];
  const address = [
    c.address,
    c.city,
    c.state,
    c.postcode,
    c.zone === "nigeria" ? "Nigeria" : c.country,
  ]
    .filter(Boolean)
    .join(", ");

  // The photos and covers filed at checkout. Covers are renamed "<ref>-book-1-<title>-<child>.jpg".
  const stored = await orderFiles(tx.reference).catch(() => ({
    photos: [] as Attachment[],
    covers: new Map<number, Attachment>(),
  }));
  const covers = items.map((i, n) => {
    const file = i.hasCover ? stored.covers.get(n) : undefined;
    return file
      ? {
          filename: `${tx.reference}-book-${n + 1}-${fileSafe(i.title)}-${fileSafe(i.child?.name ?? "")}.${file.filename.split(".").pop()}`,
          content: file.content,
        }
      : null;
  });

  const books = items
    .map((i, n) => {
      const ch = i.child ?? {};
      const answers = Object.entries(ch.answers ?? {})
        .filter(([, v]) => v)
        .map(([k, v]) => `    ${ANSWER_LABELS[k] ?? k}: ${v}`);
      return [
        `${n + 1}. ${i.title}  ×${i.quantity}`,
        `    Colouring book: ${i.colouring ? `YES, ${i.quantity}× (matching this story)` : "no"}`,
        `    For: ${ch.name ?? "?"}, age ${ch.age ?? "?"}, ${ch.gender ?? "?"}, ${ch.eyeColour ?? "?"} eyes`,
        `    From (on the cover): ${ch.from ?? "?"}`,
        ch.dedication ? `    Dedication: ${ch.dedication.replace(/\n+/g, " / ")}` : "",
        ...answers,
        i.inspiredBy?.length ? `    Story inspired by: ${i.inspiredBy.join(", ")}` : "",
        `    Photo: ${i.hasPhoto ? "attached" : "not provided"}`,
        `    Cover: ${
          covers[n]
            ? `attached (${covers[n]!.filename})`
            : i.hasCover
              ? "chosen, but it couldn't be attached: see the order in the admin"
              : "the drawn stand-in (no AI cover was made for this book)"
        }`,
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n");

  const photos = stored.photos;
  const missingPhotos = items.some((i) => i.hasPhoto) && !photos.length;

  try {
    await sendSiteEmail({
      related: { type: "order", id: tx.reference },
      inbox: "storybook",
      subject: `PAID storybook order ${tx.reference}: ${naira(tx.amount / 100)} (${t?.books ?? items.length} book${(t?.books ?? 0) === 1 ? "" : "s"}${t?.colouringBooks ? ` + ${t.colouringBooks} colouring` : ""})`,
      title: "New paid storybook order",
      replyTo: c.email ?? tx.customer?.email,
      fields: [
        ["Status", "PAID: confirmed with Paystack"],
        ["Reference", tx.reference],
        [
          "Books",
          `${t?.books ?? "?"} × ${naira(t ? t.subtotal / Math.max(1, t.books) : 0)} = ${naira(t?.subtotal)}`,
        ],
        [
          "Colouring books",
          t?.colouringBooks
            ? `${t.colouringBooks} × ${naira((t.colouringSubtotal ?? 0) / t.colouringBooks)} = ${naira(t.colouringSubtotal)}`
            : "None",
        ],
        ["Delivery", t?.delivery === 0 ? "Free" : naira(t?.delivery)],
        ["Total paid", naira(tx.amount / 100)],
        ["Customer", c.fullName],
        ["Email", c.email ?? tx.customer?.email],
        ["Phone", c.phone],
        ["Deliver to", address],
        ["Delivery notes", c.notes],
        ["Order", books],
        [
          "Covers",
          covers.some(Boolean)
            ? `${covers.filter(Boolean).length} attached (the cover of each book chosen)`
            : "None attached (no AI covers for these books)",
        ],
        [
          "Photos",
          photos.length
            ? `${photos.length} attached (one per child)`
            : missingPhotos
              ? 'Not attached here: see the order in the admin, or the "New storybook" email for each child.'
              : "None provided",
        ],
      ],
      attachments: [...photos, ...covers.filter((c) => c !== null)],
    });
  } catch (e) {
    await kvDel(marker).catch(() => undefined); // let the next attempt (reload or webhook retry) try again
    // oxlint-disable-next-line no-console
    console.error("[order email]", tx.reference, (e as { data?: unknown })?.data ?? e);
  }
}
