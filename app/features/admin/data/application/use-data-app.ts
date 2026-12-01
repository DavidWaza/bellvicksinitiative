import type { DataQueryPort } from "../ports/data.port";

/** Privacy requests: look up what's held for an email, then delete it (confirmed). */
export default function useDataApp(options: { deps: { queryPort: DataQueryPort } }) {
  const lookup = options.deps.queryPort.useLookup();
  const erase = options.deps.queryPort.useErase();
  return {
    found: lookup.data,
    looking: lookup.isPending,
    lookUp: (email: string) => lookup.mutateAsync(email.trim().toLowerCase()),
    clear: () => lookup.reset(),
    erasing: erase.isPending,
    erase: (email: string, confirm: string) => erase.mutateAsync({ email, confirm }),
  };
}
