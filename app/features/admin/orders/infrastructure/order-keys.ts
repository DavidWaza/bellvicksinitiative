/** Query keys owned by this slice (ARCHITECTURE §9.2), hanging off one root. */
export const orderKeys = {
  root: ["admin", "orders"] as const,
  list: (filters: object) => ["admin", "orders", "list", filters] as const,
  detail: (reference: string) => ["admin", "orders", "detail", reference] as const,
};
