import { randomBytes } from "node:crypto";
import {
  AGE_MAX,
  AGE_MIN,
  NAME_MAX,
} from "../../../app/features/site/storybook/domain/storybook-types";
import {
  canCharge,
  canChargeColouring,
  cartTotals,
  checkoutSchema,
  MAX_CART_LINES,
  MAX_QUANTITY,
  type CheckoutRequest,
} from "../../../app/features/site/storybook/domain/cart-types";

/**
 * POST /api/storybook/checkout — starts a Paystack payment for the cart.
 *
 * The total is computed HERE from the price settings, never taken from the browser. The full order
 * (books, each child's details and dedication, delivery address) travels with the payment as
 * Paystack metadata, so every paid order is visible in the Paystack dashboard even before the site
 * has a database. Returns Paystack's hosted payment page URL; the customer comes back to
 * /checkout/complete, which verifies the payment server-side.
 *
 * Each child's photo and each book's cover arrive as an upload ticket (`upload`; the browser sent
 * the files straight to private storage): field `photo-n` / `cover-n` for book n. They're filed
 * under orders/<month>/<reference>/ with the order, and the order email attaches them from there.
 *
 * Off until NUXT_PAYSTACK_SECRET_KEY and the prices are set.
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event);
  if (!config.paystackSecretKey)
    return apiFail("Online payment isn't switched on yet. Please contact us to order.");

  // Each attempt calls Paystack and files photos: limit them.
  const hour = Math.floor(Date.now() / 3_600_000);
  if ((await kvIncr(`limit:sbcheckout:${clientIp(event)}:${hour}`, 3600)) > 20)
    return apiFail("Too many attempts just now. Please try again in an hour, or contact us.");

  const body = await readBody<CheckoutRequest>(event).catch(() => null);
  let customer;
  try {
    customer = await checkoutSchema.validate(body?.customer, { stripUnknown: true });
  } catch (e) {
    return apiFail(e instanceof Error ? e.message : "Please check your delivery details.");
  }

  const items = (Array.isArray(body?.items) ? body!.items : []).slice(0, MAX_CART_LINES);
  const valid = items.every(
    (i) =>
      typeof i.title === "string" &&
      i.title.length <= 120 &&
      Number.isInteger(i.quantity) &&
      i.quantity >= 1 &&
      i.quantity <= MAX_QUANTITY &&
      typeof i.child?.name === "string" &&
      i.child.name.trim().length > 0 &&
      i.child.name.length <= NAME_MAX &&
      Number.isInteger(i.child.age) &&
      i.child.age >= AGE_MIN &&
      i.child.age <= AGE_MAX,
  );
  if (!items.length || !valid)
    return apiFail("Your cart looks empty or out of date. Please refresh it.");

  const pricing = await storybookPricing().catch(() => null);
  if (!pricing)
    return apiFail("We couldn't start the payment just now. Please try again in a moment.");
  if (!canCharge(pricing, customer.zone))
    return apiFail("Prices for this delivery option aren't set yet. Please contact us to order.");
  if (items.some((i) => i.colouring) && !canChargeColouring(pricing))
    return apiFail("Colouring books can't be ordered just yet. Please untick them, or contact us.");
  const totals = cartTotals(
    items.map((i) => ({ quantity: i.quantity, colouring: i.colouring === true })),
    pricing,
    customer.zone,
  );

  const reference =
    `BVSB-${Date.now().toString(36)}-${randomBytes(8).toString("hex")}`.toUpperCase(); // 64 random bits: not guessable
  const origin = siteOrigin(event);
  const clip = (s: unknown, max: number) => String(s ?? "").slice(0, max);

  // The photos and covers the browser uploaded (checked: real image types, size limits).
  const uploaded = await claimUploads(body?.upload, "order");
  if ("error" in uploaded) return apiFail(uploaded.error);
  const fileFor = (field: string) => uploaded.parts.find((p) => p.name === field) ?? null;
  // One photo per child, even if they have several books (the browser sends it on their first).
  const childKey = (i: (typeof items)[number]) => `${i.child.name.trim()}-${i.child.age}`;
  const photos: { child: string; data: Buffer; type: string }[] = [];
  for (const [n, i] of items.entries()) {
    const f = fileFor(`photo-${n}`);
    if (f && !photos.some((p) => p.child === childKey(i)))
      photos.push({ child: childKey(i), data: f.data, type: f.type });
  }
  const hasPhoto = items.map((i) => photos.some((p) => p.child === childKey(i)));
  const covers = items.map((_, n) => fileFor(`cover-${n}`));

  const res = await paystackApi<{
    status: boolean;
    message: string;
    data?: { authorization_url: string };
  }>("/transaction/initialize", {
    method: "POST",
    body: {
      email: customer.email,
      amount: Math.round(totals.total * 100), // kobo
      currency: "NGN",
      reference,
      callback_url: `${origin}/checkout/complete`,
      metadata: {
        // Shown as columns on the transaction in the Paystack dashboard.
        custom_fields: [
          { display_name: "Customer", variable_name: "customer", value: customer.fullName },
          { display_name: "Phone", variable_name: "phone", value: customer.phone },
          {
            display_name: "Books",
            variable_name: "books",
            value: items
              .map(
                (i) =>
                  `${i.quantity}× ${clip(i.title, 120)}${i.colouring === true ? " + colouring book" : ""}`,
              )
              .join("; "),
          },
          {
            display_name: "Deliver to",
            variable_name: "deliver_to",
            value: [
              customer.address,
              customer.city,
              customer.state,
              customer.postcode,
              customer.zone === "nigeria" ? "Nigeria" : customer.country,
            ]
              .filter(Boolean)
              .join(", "),
          },
        ],
        order: {
          totals,
          pricing,
          customer,
          items: items.map((i, n) => ({
            bookId: clip(i.bookId, 40),
            title: clip(i.title, 120),
            quantity: i.quantity,
            colouring: i.colouring === true,
            inspiredBy: (Array.isArray(i.inspiredBy) ? i.inspiredBy : [])
              .slice(0, 6)
              .map((s) => clip(s, 80)),
            hasPhoto: hasPhoto[n],
            hasCover: Boolean(covers[n]),
            child: {
              name: clip(i.child.name, NAME_MAX),
              age: i.child.age,
              gender: clip(i.child.gender, 4),
              eyeColour: clip(i.child.eyeColour, 10),
              from: clip(i.child.from, 40),
              dedication: clip(i.child.dedication, 150),
              answers: Object.fromEntries(
                Object.entries(i.child.answers ?? {}).map(([k, v]) => [clip(k, 12), clip(v, 200)]),
              ),
            },
          })),
        },
      },
    },
  }).catch((e) => {
    // oxlint-disable-next-line no-console
    console.error("[storybook checkout]", e?.data ?? e);
    return null;
  });

  if (!res?.status || !res.data?.authorization_url)
    return apiFail("We couldn't start the payment just now. Please try again in a moment.");

  // Records first: the order as PENDING (Paystack confirms it later), its lines, and the photos
  // and covers in the PRIVATE bucket (orders/…, readable only by fulfilment staff).
  const kobo = (naira: number) => Math.round(naira * 100);
  const orderId = await saveRecord("orders", {
    reference,
    kind: "storybook",
    customer_name: customer.fullName,
    customer_email: customer.email,
    customer_phone: customer.phone,
    delivery: {
      zone: customer.zone,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      postcode: customer.postcode ?? "",
      country: customer.zone === "nigeria" ? "Nigeria" : (customer.country ?? ""),
    },
    notes: customer.notes ?? "",
    subtotal_kobo: kobo(totals.subtotal),
    extras_kobo: kobo(totals.colouringSubtotal),
    delivery_kobo: kobo(totals.delivery),
    total_kobo: kobo(totals.total),
  });
  if (orderId) {
    const lineIds = await saveRecords(
      "order_lines",
      items.flatMap((i) => [
        {
          order_id: orderId,
          line_kind: "storybook" as const,
          title: clip(i.title, 120),
          quantity: i.quantity,
          unit_kobo: kobo(pricing.bookPrice),
          options: { bookId: clip(i.bookId, 40), inspiredBy: i.inspiredBy ?? [] } as never,
          child: {
            name: clip(i.child.name, NAME_MAX),
            age: i.child.age,
            gender: clip(i.child.gender, 4),
            eyeColour: clip(i.child.eyeColour, 10),
            from: clip(i.child.from, 40),
            dedication: clip(i.child.dedication, 150),
            answers: i.child.answers ?? {},
          } as never,
        },
        ...(i.colouring === true
          ? [
              {
                order_id: orderId,
                line_kind: "colouring" as const,
                title: `Colouring book: ${clip(i.title, 100)}`,
                quantity: i.quantity,
                unit_kobo: kobo(pricing.colouringPrice),
                // Bulk inserts send null for any key a row leaves out (not the column default),
                // so every row carries the same keys.
                options: { bookId: clip(i.bookId, 40) } as never,
                child: null,
              },
            ]
          : []),
      ]),
    );
    // Storybook line ids, in cart order (each item is a storybook line, maybe + a colouring line).
    const bookLineIds = items.reduce<{ ids: string[]; at: number }>(
      (acc, i) => {
        acc.ids.push(lineIds[acc.at] ?? "");
        acc.at += i.colouring === true ? 2 : 1;
        return acc;
      },
      { ids: [], at: 0 },
    ).ids;
    const files = await Promise.all([
      ...photos.map(async (p) => {
        const path = await savePrivateFile("orders", reference, `photo-${p.child}`, p.data, p.type);
        return path
          ? { order_id: orderId, line_id: null, kind: "child_photo", storage_path: path }
          : null;
      }),
      ...covers.map(async (c, n) => {
        if (!c) return null;
        const path = await savePrivateFile("orders", reference, `cover-${n + 1}`, c.data, c.type);
        return path
          ? {
              order_id: orderId,
              line_id: bookLineIds[n] || null,
              kind: "cover",
              storage_path: path,
            }
          : null;
      }),
    ]);
    await saveRecords(
      "order_files",
      files.filter((f) => f !== null),
    );
  }

  // Filed under the order above: the holding copies can go.
  event.waitUntil(uploaded.discard());
  return {
    status: true as const,
    message: "",
    data: { reference, authorizationUrl: res.data.authorization_url },
  };
});
