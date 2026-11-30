import type { StorybookPricing } from "../../app/features/site/storybook/domain/cart-types";
import { toPublicSettings } from "../../app/shared/site-settings";

/**
 * Storybook prices as they are NOW (admin → Settings). The server's word is final: checkout
 * charges these, whatever the browser showed. Throws if the database can't be read.
 */
export async function storybookPricing(): Promise<StorybookPricing> {
  const { bookPrice, colouringPrice, deliveryNigeria, deliveryInternational } = toPublicSettings(
    await readSettings(),
  ).storybook;
  return { bookPrice, colouringPrice, deliveryNigeria, deliveryInternational };
}

export const apiFail = (message: string) => ({ status: false as const, message, data: null });
