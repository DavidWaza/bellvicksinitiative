// Barrel: domain and port types only (ARCHITECTURE §9.2).
export * from "./domain/donation-status";
export * from "./domain/donation-types";
export type { DonationsQueryPort, DonationsServicePort } from "./ports/donations.port";
