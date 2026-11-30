<template>
  <NSection
    tone="cream"
    spacing="none"
    labelledby="shop-checkout-title"
    class="min-h-[70vh] py-8 md:py-12"
  >
    <NContainer>
      <div class="mx-auto max-w-5xl">
        <NuxtLink
          :to="ROUTES.shopBag"
          class="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-bold text-forest-500 hover:bg-base-100"
        >
          <NIcon name="arrowLeft" /> Back to your bag
        </NuxtLink>
        <h1
          id="shop-checkout-title"
          class="font-display mt-2 text-3xl font-semibold text-forest-900 md:text-4xl"
        >
          Checkout
        </h1>

        <p v-if="!ready" class="mt-8 text-base-550">Loading your bag…</p>

        <NEmptyState
          v-else-if="!priced.length"
          icon="shoppingBag"
          tone="sun"
          title="Your bag is empty"
          class="mt-8"
        >
          Add something to your bag before checking out.
          <template #actions>
            <NButton :to="ROUTES.shop">Shop for yourself</NButton>
            <NButton :to="ROUTES.shopGive" color="coral">Give to a child</NButton>
          </template>
        </NEmptyState>

        <form
          v-else
          class="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]"
          novalidate
          @submit.prevent="onPay"
        >
          <div class="flex min-w-0 flex-col gap-6">
            <!-- Can't be paid for yet (something unavailable / delivery not set) -->
            <div
              v-if="blocked"
              class="flex items-start gap-3 rounded-2xl bg-sun-100 p-4 text-sm text-base-900"
              role="note"
            >
              <NIcon name="info" size="1.4rem" class="shrink-0 text-sun-600" />
              <p>{{ blocked }}</p>
            </div>

            <fieldset
              class="grid min-w-0 gap-5 rounded-3xl bg-base-0 p-6 shadow-soft sm:grid-cols-2"
            >
              <legend class="font-display float-left mb-1 text-xl font-semibold text-forest-900">
                Your details
              </legend>
              <NField v-slot="f" label="Full name" :error="errors.fullName" class="sm:col-span-2">
                <NInput
                  :id="f.id"
                  v-model="fullName"
                  autocomplete="name"
                  :aria-describedby="f.describedby"
                  :invalid="f.invalid"
                />
              </NField>
              <NField v-slot="f" label="Email" :error="errors.email" hint="Your receipt goes here.">
                <NInput
                  :id="f.id"
                  v-model="email"
                  type="email"
                  autocomplete="email"
                  :aria-describedby="f.describedby"
                  :invalid="f.invalid"
                />
              </NField>
              <NField v-slot="f" label="Phone" :error="errors.phone">
                <NInput
                  :id="f.id"
                  v-model="phone"
                  type="tel"
                  autocomplete="tel"
                  inputmode="tel"
                  :aria-describedby="f.describedby"
                  :invalid="f.invalid"
                />
              </NField>
            </fieldset>

            <!-- Delivery: only for items for yourself -->
            <fieldset
              v-if="hasSelf"
              class="grid min-w-0 gap-5 rounded-3xl bg-base-0 p-6 shadow-soft sm:grid-cols-2"
            >
              <legend class="font-display float-left mb-1 text-xl font-semibold text-forest-900">
                Delivery (Nigeria)
              </legend>
              <NField v-slot="f" label="Address" :error="errors.address" class="sm:col-span-2">
                <NTextarea
                  :id="f.id"
                  v-model="address"
                  :rows="2"
                  autocomplete="street-address"
                  :aria-describedby="f.describedby"
                  :invalid="f.invalid"
                />
              </NField>
              <NField v-slot="f" label="City or town" :error="errors.city">
                <NInput
                  :id="f.id"
                  v-model="city"
                  autocomplete="address-level2"
                  :aria-describedby="f.describedby"
                  :invalid="f.invalid"
                />
              </NField>
              <NField v-slot="f" label="State" :error="errors.state">
                <NInput
                  :id="f.id"
                  v-model="state"
                  autocomplete="address-level1"
                  :aria-describedby="f.describedby"
                  :invalid="f.invalid"
                />
              </NField>
            </fieldset>

            <!-- Gifts: nothing is delivered to the buyer -->
            <fieldset
              v-if="hasGifts"
              class="grid min-w-0 gap-4 rounded-3xl border-2 border-coral-150 bg-coral-50 p-6"
            >
              <legend
                class="font-display float-left mb-1 flex items-center gap-2 text-xl font-semibold text-forest-900"
              >
                <NIcon name="heart" weight="fill" class="text-coral-500" /> Your gifts for children
              </legend>
              <p class="text-sm text-base-700">
                We give these to children who need them. <strong>Nothing is sent to you</strong>
                for them, so no address is needed.
              </p>
              <NField
                v-slot="f"
                label="A message to go with your gift"
                optional
                :error="errors.giftMessage"
                hint="e.g. Study hard and dream big! (We may share it with the child.)"
              >
                <NTextarea
                  :id="f.id"
                  v-model="giftMessage"
                  :rows="2"
                  :aria-describedby="f.describedby"
                  :invalid="f.invalid"
                />
              </NField>
            </fieldset>
          </div>

          <!-- Summary -->
          <aside
            aria-labelledby="shop-summary-title"
            class="rounded-3xl bg-base-0 p-6 shadow-soft lg:sticky lg:top-28"
          >
            <h2 id="shop-summary-title" class="font-display text-xl font-semibold text-forest-900">
              Order summary
            </h2>
            <template v-for="group in GROUPS" :key="group.kind">
              <div v-if="priced.some((l) => l.kind === group.kind)" class="mt-4">
                <p
                  :class="
                    cn(
                      'text-xs font-bold tracking-widest uppercase',
                      group.kind === 'gift' ? 'text-coral-700' : 'text-base-600',
                    )
                  "
                >
                  {{ group.label }}
                </p>
                <ul role="list" class="mt-2 grid gap-2 text-sm">
                  <li
                    v-for="l in priced.filter((x) => x.kind === group.kind)"
                    :key="l.slug + l.colour + l.size"
                    class="flex justify-between gap-3"
                  >
                    <span class="text-base-700">
                      {{ l.quantity }}× {{ l.name }}
                      <span v-if="l.size || (l.colour && l.kind === 'self')" class="text-base-550"
                        >({{ [l.colour, l.size].filter(Boolean).join(", ") }})</span
                      >
                    </span>
                    <span class="shrink-0 font-bold">{{ formatMoney(l.total) }}</span>
                  </li>
                </ul>
              </div>
            </template>
            <dl class="mt-4 grid gap-2 border-t border-base-150 pt-3 text-sm">
              <div v-if="hasSelf" class="flex justify-between">
                <dt class="text-base-600">Delivery</dt>
                <dd>
                  {{
                    settings.deliveryNgn < 0
                      ? "Not set yet"
                      : totals.delivery === 0
                        ? "Free"
                        : formatMoney(totals.delivery)
                  }}
                </dd>
              </div>
              <div class="flex justify-between text-base">
                <dt class="font-bold">Total</dt>
                <dd class="font-bold">{{ formatMoney(totals.total) }}</dd>
              </div>
            </dl>
            <NButton
              type="submit"
              size="lg"
              class="mt-6 w-full px-6 whitespace-nowrap"
              :disabled="Boolean(blocked) || busy"
            >
              <NIcon :name="busy ? 'spinner' : 'privacy'" :class="busy && 'animate-spin'" />
              {{ busy ? "Opening secure payment…" : `Pay ${formatMoney(totals.total)}` }}
            </NButton>
            <p class="mt-3 text-center text-xs text-base-550">
              Secure payment by Paystack. We never see your card details.
            </p>
            <div class="mt-5 flex items-start gap-3 rounded-2xl bg-mint-100 p-4 text-sm">
              <NIcon name="heart" weight="fill" size="1.25rem" class="mt-0.5 text-coral-500" />
              <p>
                <strong>Every item was donated.</strong> The proceeds go to humanitarian work for
                children and communities across Nigeria.
              </p>
            </div>
          </aside>
        </form>
      </div>
    </NContainer>
  </NSection>
</template>

<script setup lang="ts">
import { toTypedSchema } from "@vee-validate/yup";
import { useForm } from "vee-validate";
import { ROUTES } from "~/shared/site-routes";
import { formatMoney } from "~/utils/format-money";
import { blockedReason, shopCheckoutSchema, shopTotals } from "../../domain/shop-checkout";

const { priced, problems, settings, ready } = useBagItems();
const { startPayment, isStarting } = useShopCheckout();

const totals = computed(() => shopTotals(priced.value, settings.value));
/** Unavailable lines must be removed in the bag first, so the buyer sees what they pay for. */
const blocked = computed(() =>
  problems.value.length
    ? `${problems.value.join(" ")} Please update your bag.`
    : blockedReason(priced.value, settings.value),
);
const hasSelf = computed(() => priced.value.some((l) => l.kind === "self"));
const hasGifts = computed(() => priced.value.some((l) => l.kind === "gift"));
const GROUPS = [
  { kind: "self", label: "For you" },
  { kind: "gift", label: "♥ Given to children" },
] as const;

const { defineField, errors, handleSubmit, setFieldValue } = useForm({
  validationSchema: toTypedSchema(shopCheckoutSchema),
  initialValues: { needsDelivery: false },
});
watch(hasSelf, (v) => setFieldValue("needsDelivery", v), { immediate: true });
const [fullName] = defineField("fullName");
const [email] = defineField("email");
const [phone] = defineField("phone");
const [address] = defineField("address");
const [city] = defineField("city");
const [state] = defineField("state");
const [giftMessage] = defineField("giftMessage");

/** Stays true while the browser leaves for Paystack. */
const redirecting = ref(false);
const busy = computed(() => isStarting.value || redirecting.value);
const onPageShow = (e: PageTransitionEvent) => e.persisted && (redirecting.value = false);
onMounted(() => window.addEventListener("pageshow", onPageShow));
onBeforeUnmount(() => window.removeEventListener("pageshow", onPageShow));

const onPay = handleSubmit(async (customer) => {
  if (blocked.value) return;
  try {
    const url = await startPayment({
      customer,
      lines: priced.value.map(({ kind, slug, quantity, colour, size }) => ({
        kind,
        slug,
        quantity,
        colour,
        size,
      })),
    });
    redirecting.value = true;
    window.location.assign(url); // Paystack's hosted page; it returns to /shop/checkout/complete
  } catch (error) {
    push.error({
      title: "Couldn't start the payment",
      message: error instanceof Error ? error.message : "Please try again.",
    });
  }
});
</script>
