<template>
  <div>
    <NPageHero eyebrow="Send Relief" :breadcrumbs="[{ label: 'Donate' }]">
      Give a child the future <NHeadingHighlight>they deserve</NHeadingHighlight>
      <template #lead>
        Your gift supports books for out-of-school children, healthy food and clean water. Give once
        or monthly, in Naira or your own currency.
      </template>
    </NPageHero>

    <NSection tone="white" aria-label="Give a gift">
      <NContainer class="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        <NCard class="p-6 sm:p-8">
          <div v-if="pledged" role="status" class="flex flex-col items-center py-10 text-center">
            <NIconBlob icon="heart" tone="coral" class="size-20" />
            <h2 class="font-display mt-5 text-2xl font-semibold text-forest-900">
              Thank you, {{ pledged.name }}!
            </h2>
            <p class="mt-3 max-w-md text-base-600">
              We've recorded your pledge of
              <strong class="text-base-900">{{
                formatMoney(pledged.amount, pledged.currency)
              }}</strong>
              {{ pledged.frequency === "monthly" ? "a month" : "" }}. Our team will email
              <strong class="text-base-900">{{ pledged.email }}</strong> with how to complete your
              gift.
            </p>
            <NButton class="mt-6" variant="ghost" color="brand" @click="pledged = null"
              >Make another pledge</NButton
            >
          </div>

          <form v-else class="grid gap-6" novalidate @submit.prevent="onSubmit">
            <NChoiceGroup
              v-model="frequency"
              legend="How often?"
              name="frequency"
              :options="FREQUENCIES"
            />

            <NField v-slot="f" label="Give to" :error="errors.target">
              <NSelect
                :id="f.id"
                v-model="target"
                :options="targetOptions"
                :aria-describedby="f.describedby"
                :invalid="f.invalid"
              />
            </NField>

            <NChoiceGroup
              v-model="currency"
              legend="Currency"
              name="currency"
              :options="SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))"
            />

            <fieldset class="grid gap-2">
              <legend class="mb-1.5 text-sm font-bold text-base-900">Amount</legend>
              <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button
                  v-for="preset in presets"
                  :key="preset"
                  type="button"
                  :aria-pressed="amount === preset"
                  :class="
                    cn(
                      'flex min-h-12 cursor-pointer items-center justify-center rounded-xl border font-bold transition-colors',
                      amount === preset
                        ? 'border-forest-500 bg-forest-500 text-base-0'
                        : 'border-base-500 bg-base-0 text-base-900 hover:border-forest-500',
                    )
                  "
                  @click="amount = preset"
                >
                  {{ formatMoney(preset, currency as Currency) }}
                </button>
              </div>
              <NField
                v-slot="f"
                label="Or enter another amount"
                :error="errors.amount"
                class="mt-2"
              >
                <!-- The selected currency's sign, inside the box (decorative: the currency is
                     announced by the Currency choice above) -->
                <div class="relative">
                  <span
                    aria-hidden="true"
                    class="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-medium text-base-500"
                    >{{ symbol }}</span
                  >
                  <NInput
                    :id="f.id"
                    v-model="amountText"
                    type="number"
                    inputmode="decimal"
                    min="0"
                    step="any"
                    :style="{ paddingLeft: `calc(1.6rem + ${symbol.length}ch)` }"
                    :aria-describedby="f.describedby"
                    :invalid="f.invalid"
                  />
                </div>
              </NField>
            </fieldset>

            <div class="grid gap-5 sm:grid-cols-2">
              <NField v-slot="f" label="Full name" :error="errors.name">
                <NInput
                  :id="f.id"
                  v-model="name"
                  v-bind="nameAttrs"
                  autocomplete="name"
                  :aria-describedby="f.describedby"
                  :invalid="f.invalid"
                />
              </NField>
              <NField v-slot="f" label="Email" :error="errors.email">
                <NInput
                  :id="f.id"
                  v-model="email"
                  v-bind="emailAttrs"
                  type="email"
                  autocomplete="email"
                  :aria-describedby="f.describedby"
                  :invalid="f.invalid"
                />
              </NField>
            </div>

            <NField v-slot="f" label="Additional information" optional :error="errors.message">
              <NTextarea
                :id="f.id"
                v-model="message"
                v-bind="messageAttrs"
                :rows="4"
                :aria-describedby="f.describedby"
                :invalid="f.invalid"
              />
            </NField>

            <!-- One-off naira gifts are paid online. Monthly gifts, and gifts in currencies Paystack
                 can't charge yet, are pledged: the team follows up. -->
            <div
              v-if="!payOnline"
              class="flex items-start gap-3 rounded-2xl bg-sky-50 p-4 text-sm text-base-900"
              role="note"
            >
              <NIcon name="info" size="1.4rem" class="shrink-0 text-sky-700" />
              <p v-if="frequency === 'monthly'">
                <strong>Monthly gifts are pledged.</strong> We'll email you to set up your monthly
                gift. To give once by card now, choose One-off.
              </p>
              <p v-else>
                <strong>Online payment is in Naira.</strong> Gifts in {{ currency }} are pledged:
                we'll email you how to complete your gift. To pay by card now, choose NGN (cards
                from abroad are welcome).
              </p>
            </div>

            <NButton type="submit" size="lg" :disabled="busy" class="w-full px-6 whitespace-nowrap">
              <NIcon
                :name="busy ? 'spinner' : 'heart'"
                weight="fill"
                :class="busy && 'animate-spin'"
              />
              {{ busy ? (payOnline ? "Opening secure payment…" : "Sending…") : submitLabel }}
            </NButton>
            <p class="text-center text-xs text-base-550">
              <template v-if="payOnline">
                <NIcon name="privacy" class="mr-1 inline align-[-2px]" />Secure payment by Paystack.
                We never see your card details.
              </template>
              <template v-else>No payment is taken for a pledge.</template>
              See our
              <NuxtLink :to="ROUTES.privacy" class="underline underline-offset-2"
                >privacy policy</NuxtLink
              >.
            </p>
          </form>
        </NCard>

        <aside aria-label="Why give" class="grid content-start gap-4">
          <NBlobImage
            :image="IMAGE"
            mask="blob-2"
            sizes="xs:92vw sm:92vw md:36vw"
            class="aspect-[1.15] w-full"
          />
          <h2 class="font-display mt-4 text-2xl font-semibold text-forest-900">
            Where your gift goes
          </h2>
          <ul role="list" class="grid gap-3">
            <li v-for="item in WHERE" :key="item.title" class="flex items-start gap-3">
              <NIconBlob :icon="item.icon" :tone="item.tone" class="size-11" />
              <div>
                <h3 class="font-bold text-base-900">{{ item.title }}</h3>
                <p class="text-sm text-base-550">{{ item.text }}</p>
              </div>
            </li>
          </ul>
          <p class="mt-2 text-sm text-base-550">
            Prefer to talk to someone? Call
            <NLink
              :to="SITE_INFO.phones[0].href"
              class="font-bold text-forest-500 underline underline-offset-4"
              >{{ SITE_INFO.phones[0].display }}</NLink
            >
            or
            <NuxtLink
              :to="ROUTES.contact"
              class="font-bold text-forest-500 underline underline-offset-4"
              >contact us</NuxtLink
            >.
          </p>
        </aside>
      </NContainer>
    </NSection>
  </div>
</template>

<script setup lang="ts">
import { toTypedSchema } from "@vee-validate/yup";
import { useForm } from "vee-validate";
import { photo } from "~/shared/photos";
import { SITE_INFO } from "~/shared/site-info";
import { ROUTES } from "~/shared/site-routes";
import {
  currencySymbol,
  formatMoney,
  SUPPORTED_CURRENCIES,
  type Currency,
} from "~/utils/format-money";
import type { IconName } from "~/utils/icons";
import type { Tone } from "~/utils/tones";
import {
  canPayOnline,
  GREATEST_NEED,
  FREQUENCIES,
  MAX_ONLINE_GIFT_NGN,
  MIN_ONLINE_GIFT_NGN,
  parseTarget,
  pledgeSchema,
  PRESET_AMOUNTS,
  type DonationPledge,
} from "../../domain/donate-types";

const route = useRoute();
const { pledge, startPayment, isPending } = useDonate();
const pledged = ref<DonationPledge | null>(null);

const { defineField, errors, handleSubmit, resetForm, isSubmitting, setFieldError } = useForm({
  validationSchema: toTypedSchema(pledgeSchema),
  initialValues: {
    target: "greatest-need",
    currency: "NGN",
    frequency: "once",
    amount: PRESET_AMOUNTS.NGN[1],
  },
});
const [target] = defineField("target");
// The causes live in the database and load in the browser. The page is prerendered without a
// query string, so ?cause=… is applied after mount (during setup the server and client HTML
// would disagree), and only once the causes are known: an unknown or deleted cause falls back
// to "Where it's needed most".
const { options: targetOptions, isLoaded: targetsLoaded } = useDonationTargets();
onMounted(() => {
  const wanted = parseTarget(route.query.cause);
  watch(
    targetsLoaded,
    (loaded) => {
      if (!loaded) return;
      target.value = targetOptions.value.some((o) => o.value === wanted)
        ? wanted
        : GREATEST_NEED.value;
    },
    { immediate: true },
  );
});
const [currency] = defineField("currency");
const [frequency] = defineField("frequency");
const [amount] = defineField("amount");
const [name, nameAttrs] = defineField("name");
const [email, emailAttrs] = defineField("email");
const [message, messageAttrs] = defineField("message");

const presets = computed(() => PRESET_AMOUNTS[(currency.value ?? "NGN") as Currency]);
const symbol = computed(() => currencySymbol((currency.value ?? "NGN") as Currency));
// Switching currency resets the amount to that currency's second preset.
watch(currency, (c) => (amount.value = PRESET_AMOUNTS[(c ?? "NGN") as Currency][1]));

/** Free-text amount, kept in sync with the numeric field (empty when a preset is chosen). */
const amountText = computed({
  get: () => (amount.value && !presets.value.includes(amount.value) ? String(amount.value) : ""),
  // A number input's v-model hands back a number (Vue casts type="number"), or "" when empty.
  set: (v: string | number) => {
    const text = String(v).trim();
    const n = Number(text);
    amount.value = text === "" || Number.isNaN(n) ? undefined : n;
  },
});

/** One-off gifts in naira are paid by card ("Give"); everything else is pledged ("Pledge"). */
const payOnline = computed(() => canPayOnline(currency.value) && frequency.value === "once");
/** Stays true while the browser leaves for Paystack's page. */
const redirecting = ref(false);
// Coming Back from Paystack's page restores this page from the browser cache: re-enable the button.
const onPageShow = (e: PageTransitionEvent) => {
  if (e.persisted) redirecting.value = false;
};
onMounted(() => window.addEventListener("pageshow", onPageShow));
onBeforeUnmount(() => window.removeEventListener("pageshow", onPageShow));
const busy = computed(() => isSubmitting.value || isPending.value || redirecting.value);

const submitLabel = computed(() => {
  const value = amount.value
    ? formatMoney(amount.value, (currency.value ?? "NGN") as Currency)
    : "";
  const verb = payOnline.value ? "Give" : "Pledge";
  return `${verb} ${value}${frequency.value === "monthly" ? " a month" : ""}`.replace("  ", " ");
});

const onSubmit = handleSubmit(async (values) => {
  if (canPayOnline(values.currency) && values.frequency === "once") {
    if (values.amount < MIN_ONLINE_GIFT_NGN || values.amount > MAX_ONLINE_GIFT_NGN) {
      setFieldError(
        "amount",
        `Please give between ${formatMoney(MIN_ONLINE_GIFT_NGN)} and ${formatMoney(MAX_ONLINE_GIFT_NGN)} online.`,
      );
      return;
    }
    try {
      const url = await startPayment(values);
      redirecting.value = true;
      window.location.assign(url); // Paystack's hosted page; it returns to /donate/complete
    } catch (error) {
      push.error({
        title: "Couldn't start the payment",
        message: error instanceof Error ? error.message : "Please try again.",
      });
    }
    return;
  }
  try {
    await pledge(values);
    pledged.value = values;
    resetForm();
  } catch (error) {
    push.error({
      title: "Couldn't record your pledge",
      message: error instanceof Error ? error.message : "Please try again.",
    });
  }
});

const IMAGE = photo("/images/donate/hero.jpg", "boysInUniform", "Children smiling");
const WHERE: { title: string; text: string; icon: IconName; tone: Tone }[] = [
  {
    title: "Education",
    text: "New books and supplies for out-of-school children.",
    icon: "education",
    tone: "sky",
  },
  { title: "Health", text: "Healthy food for vulnerable families.", icon: "food", tone: "coral" },
  {
    title: "Clean water",
    text: "Portable, clean water for communities in Lokoja.",
    icon: "water",
    tone: "mint",
  },
];
</script>
