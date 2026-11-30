import type { GiftItem } from "../domain/gift-items";
import { checkLines } from "../domain/shop-checkout";
import {
  MAX_BAG_LINES,
  MAX_LINE_QUANTITY,
  type BagItem,
  type BagLine,
  type Product,
} from "../domain/shop-types";

const STORAGE_KEY = "bv-shop-bag";
let persisting = false;

/**
 * The shopping bag: shared across pages with useState and remembered in this browser
 * (localStorage). Loaded only after mount (`ready`), so prerendered HTML and the first client
 * render agree. Same pattern as the storybook cart (its saver runs in a detached effect scope so
 * it outlives the page that loaded it). Separate from the storybook cart on purpose: features
 * don't import each other.
 */
export default function useBag() {
  const lines = useState<BagLine[]>("gs-bag", () => []);
  const ready = useState("gs-bag-ready", () => false);

  onMounted(() => {
    if (ready.value) return;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      // Only well-formed lines; whether they're still sold is checked against the catalogue
      // where it matters (useBagItems, and the server at checkout).
      if (Array.isArray(saved))
        lines.value = saved
          .filter(
            (l) =>
              l &&
              typeof l.key === "string" &&
              typeof l.slug === "string" &&
              Number.isInteger(l.quantity),
          )
          .slice(0, MAX_BAG_LINES);
    } catch {
      /* private mode or corrupt data: start empty */
    }
    ready.value = true;
    if (!persisting) {
      persisting = true;
      effectScope(true).run(() =>
        watch(
          lines,
          (value) => {
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
            } catch {
              /* storage full or blocked: the bag still works for this visit */
            }
          },
          { deep: true },
        ),
      );
    }
  });

  const clamp = (n: number) => Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.round(n)));

  function add(product: Product, options: { colour?: string; size?: string; quantity?: number }) {
    const key = ["self", product.slug, options.colour ?? "", options.size ?? ""].join("|");
    put({
      key,
      kind: "self",
      slug: product.slug,
      quantity: clamp(options.quantity ?? 1),
      colour: options.colour,
      size: options.size,
    });
  }
  /** Give to a child: bought and donated, not for the buyer. */
  function addGift(gift: GiftItem, quantity = 1) {
    put({ key: `gift|${gift.slug}`, kind: "gift", slug: gift.slug, quantity: clamp(quantity) });
  }
  function put(line: BagLine) {
    const existing = lines.value.find((l) => l.key === line.key);
    if (existing) setQuantity(line.key, existing.quantity + line.quantity);
    else if (lines.value.length < MAX_BAG_LINES) lines.value = [...lines.value, line];
  }
  const remove = (key: string) => (lines.value = lines.value.filter((l) => l.key !== key));
  const setQuantity = (key: string, quantity: number) =>
    (lines.value = lines.value.map((l) =>
      l.key === key ? { ...l, quantity: clamp(quantity) } : l,
    ));
  const clear = () => (lines.value = []);

  const count = computed(() => lines.value.reduce((n, l) => n + l.quantity, 0));

  return { lines, count, ready, add, addGift, remove, setQuantity, clear };
}

/**
 * The bag joined with the catalogue, for the bag and checkout pages: what each line is, its price,
 * and `problems` for lines that can't be bought any more (sold out, no longer listed). Prices
 * are only shown, never trusted: the server prices the order again.
 */
export function useBagItems() {
  const bag = useBag();
  const shop = useShopCatalogue();
  const checked = computed(() =>
    checkLines(
      bag.lines.value.map((l) => ({ ...l, kind: l.kind ?? "self" })),
      shop.catalogue.value,
    ),
  );
  const items = computed(() =>
    bag.lines.value.flatMap((line, n): BagItem[] => {
      const p = checked.value.byLine[n];
      if (!p) return [];
      return [
        {
          key: line.key,
          slug: line.slug,
          kind: p.kind,
          name: p.name,
          price: p.price,
          quantity: p.quantity,
          total: p.total,
          colour: p.colour,
          size: p.size,
          product: p.kind === "self" ? (shop.product(line.slug) ?? undefined) : undefined,
          gift:
            p.kind === "gift"
              ? (shop.gifts.value.find((g) => g.slug === line.slug) ?? shop.kit.value ?? undefined)
              : undefined,
        },
      ];
    }),
  );
  /** Lines in the bag that aren't shown in `items`. */
  const unavailable = computed(() =>
    bag.lines.value.filter((l) => !items.value.some((i) => i.key === l.key)),
  );
  return {
    ...bag,
    items,
    priced: computed(() => checked.value.priced),
    problems: computed(() => checked.value.problems),
    unavailable,
    /** Drops every line that can't be bought any more. */
    removeUnavailable: () => unavailable.value.forEach((l) => bag.remove(l.key)),
    forYou: computed(() => items.value.filter((i) => i.kind === "self")),
    gifts: computed(() => items.value.filter((i) => i.kind === "gift")),
    subtotal: computed(() => items.value.reduce((n, i) => n + i.total, 0)),
    settings: shop.settings,
    /** The catalogue has arrived AND the bag has loaded from this browser. */
    ready: computed(() => bag.ready.value && shop.loaded.value),
    catalogueError: shop.error,
  };
}
