import type { UseMutationReturnType } from "@tanstack/vue-query";
import type { PersonRecords } from "../domain/exports";

export type EraseResult = Record<string, number>;

export interface DataServicePort {
  /** What the site holds for one email address (counts). */
  lookup: (email: string) => Promise<PersonRecords>;
  /** Carries out a privacy request; `confirm` repeats the email. */
  erase: (email: string, confirm: string) => Promise<EraseResult>;
}

export interface DataQueryPort {
  useLookup: () => UseMutationReturnType<PersonRecords, Error, string, unknown>;
  useErase: () => UseMutationReturnType<
    EraseResult,
    Error,
    { email: string; confirm: string },
    unknown
  >;
}
