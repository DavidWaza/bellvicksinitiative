<template>
  <NSection
    tone="cream"
    spacing="none"
    labelledby="shop-complete-title"
    class="min-h-[70vh] py-12 md:py-16"
  >
    <NContainer>
      <div class="mx-auto flex max-w-lg flex-col items-center text-center" role="status">
        <template v-if="state === 'checking'">
          <NIconBlob icon="spinner" tone="sky" class="size-20 [&_svg]:animate-spin" />
          <h1
            id="shop-complete-title"
            class="font-display mt-6 text-3xl font-semibold text-forest-900"
          >
            Confirming your payment…
          </h1>
          <p class="mt-3 text-base-600">This only takes a moment. Please don't close this page.</p>
        </template>

        <template v-else-if="state === 'paid' && order">
          <NIconBlob icon="check" tone="mint" class="size-20" />
          <h1
            id="shop-complete-title"
            class="font-display mt-6 text-3xl font-semibold text-forest-900"
          >
            Thank you{{ order.name ? `, ${order.name}` : "" }}!
          </h1>
          <p class="mt-3 text-base-600">
            We've received your payment of
            <strong class="text-base-900">{{ formatMoney(order.total) }}</strong> and emailed your
            receipt to <strong class="text-base-900">{{ order.email }}</strong>.
          </p>
          <div v-if="gifts.length" class="mt-6 w-full rounded-3xl bg-coral-50 p-5 text-left">
            <p class="flex items-center gap-2 font-bold text-coral-700">
              <NIcon name="heart" weight="fill" /> Given to children
            </p>
            <ul role="list" class="mt-2 grid gap-1 text-sm text-base-900">
              <li v-for="(l, i) in gifts" :key="i">{{ l.quantity }}× {{ l.name }}</li>
            </ul>
            <p class="mt-2 text-sm text-base-600">We'll give these to children who need them.</p>
          </div>
          <div
            v-if="forYou.length"
            class="mt-4 w-full rounded-3xl bg-base-0 p-5 text-left shadow-soft"
          >
            <p class="font-bold text-forest-900">For you</p>
            <ul role="list" class="mt-2 grid gap-1 text-sm text-base-900">
              <li v-for="(l, i) in forYou" :key="i">{{ l.quantity }}× {{ l.name }}</li>
            </ul>
            <p class="mt-2 text-sm text-base-600">We'll be in touch to arrange delivery.</p>
          </div>
          <p class="mt-4 text-sm text-base-550">Order reference: {{ order.reference }}</p>
          <div class="mt-6 flex flex-wrap justify-center gap-3">
            <NButton :to="ROUTES.shop" color="brand">Back to the shop</NButton>
            <NButton :to="ROUTES.shopGive" variant="ghost" color="coral"
              >Give to another child</NButton
            >
          </div>
        </template>

        <template v-else>
          <NIconBlob icon="warning" tone="coral" class="size-20" />
          <h1
            id="shop-complete-title"
            class="font-display mt-6 text-3xl font-semibold text-forest-900"
          >
            Payment not confirmed
          </h1>
          <p class="mt-3 text-base-600">{{ message }}</p>
          <p v-if="reference" class="mt-2 text-sm text-base-550">Reference: {{ reference }}</p>
          <div class="mt-8 flex flex-wrap justify-center gap-3">
            <NButton :to="ROUTES.shopBag" color="coral">Back to your bag</NButton>
            <NButton :to="ROUTES.contact" variant="ghost" color="brand">Contact us</NButton>
          </div>
        </template>
      </div>
    </NContainer>
  </NSection>
</template>

<script setup lang="ts">
import { ROUTES } from "~/shared/site-routes";
import { formatMoney } from "~/utils/format-money";
import type { PaidShopOrder } from "../../domain/shop-checkout";

/**
 * Paystack returns the buyer here with ?reference=…; OUR server verifies it with Paystack, then the
 * bag is emptied. Same handling as the storybook and donation confirmations: read the reference
 * from the ROUTE (window.location briefly lacks the query while a prerendered page hydrates), keep
 * it for this tab, and take it out of the address bar.
 */
const { confirmPayment } = useShopCheckout();
const bag = useBag();

const state = ref<"checking" | "paid" | "failed">("checking");
const order = ref<PaidShopOrder | null>(null);
const message = ref("");
const reference = ref("");
const gifts = computed(() => order.value?.lines.filter((l) => l.kind === "gift") ?? []);
const forYou = computed(() => order.value?.lines.filter((l) => l.kind === "self") ?? []);

const route = useRoute();
const router = useRouter();
const paramOf = () =>
  String(route.query.reference ?? route.query.trxref ?? "") ||
  new URLSearchParams(window.location.search).get("reference") ||
  new URLSearchParams(window.location.search).get("trxref") ||
  "";
const SESSION_KEY = "bv-shop-reference";
const readSession = () => {
  try {
    return sessionStorage.getItem(SESSION_KEY) ?? "";
  } catch {
    return "";
  }
};
const keep = (ref: string) => {
  try {
    sessionStorage.setItem(SESSION_KEY, ref);
  } catch {
    /* private mode */
  }
};

useHead({ meta: [{ name: "referrer", content: "no-referrer" }] });

onMounted(async () => {
  reference.value = paramOf();
  for (let i = 0; !reference.value && i < 10; i++) {
    await new Promise((r) => setTimeout(r, 100));
    reference.value = paramOf();
  }
  if (reference.value) {
    keep(reference.value);
    await router.replace({ query: {} });
  } else reference.value = readSession();
  if (!reference.value) {
    state.value = "failed";
    message.value = "We couldn't find a payment to confirm.";
    return;
  }
  try {
    order.value = await confirmPayment(reference.value);
    state.value = "paid";
    bag.clear();
  } catch (error) {
    state.value = "failed";
    message.value = error instanceof Error ? error.message : "We couldn't confirm the payment.";
  }
});
</script>
