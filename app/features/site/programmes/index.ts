// Barrel: domain, query keys and port types only (ARCHITECTURE §9.2). The focus areas are static
// content; their causes come from the database.
export * from "./domain/programmes-content";
export { programmesQueryKeys } from "./adapters/programmes-query-adapter";
export type { ProgrammesQueryPort, ProgrammesServicePort } from "./ports/programmes.port";
