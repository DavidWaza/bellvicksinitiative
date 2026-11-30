import { readApiData } from "~/shared/response-helpers";
import { toPublicSettings, type PublicSettings } from "~/shared/site-settings";
import { useSettingsQueryAdapter } from "../adapters/settings-query-adapter";
import type { StorybookPricing } from "../domain/cart-types";
import useSettingsHttpAdapter from "../infrastructure/services/settings-http-adapter";

/** "Not set" everywhere: nothing can be charged until the real settings arrive. */
const UNSET = toPublicSettings({} as Parameters<typeof toPublicSettings>[0]);

/**
 * Composition root: storybook prices and delivery time from admin → Settings. Fetched in the
 * browser (not baked into the prerendered pages), so a price change shows without a rebuild.
 * The server prices every order again at checkout.
 */
export default function useStorybookSettings() {
  const query = useSettingsQueryAdapter(useSettingsHttpAdapter()).useSettingsQuery();
  const settings = computed<PublicSettings>(() => readApiData(query.data.value, UNSET));
  return {
    pricing: computed<StorybookPricing>(() => {
      const { bookPrice, colouringPrice, deliveryNigeria, deliveryInternational } =
        settings.value.storybook;
      return { bookPrice, colouringPrice, deliveryNigeria, deliveryInternational };
    }),
    deliveryDays: computed(() => settings.value.storybook.deliveryDays),
    /** Arrived (or failed: prices then stay "not set", so nothing is charged). */
    settled: computed(() => Boolean(query.data.value) || Boolean(query.error.value)),
  };
}
