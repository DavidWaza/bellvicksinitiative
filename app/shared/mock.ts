/**
 * Resolves `value` after `ms`: fake latency for the parts that still run in the browser without a
 * server call (the storybook's story generator), so loading states render at least once
 * (ARCHITECTURE §9.1). On the server the delay is skipped: SSR must not hold a page for a fake wait.
 */
export async function mockLatency<T>(value: T, ms: number): Promise<T> {
  if (import.meta.client) await new Promise((resolve) => setTimeout(resolve, ms));
  return value;
}
