import { downscaleToJpeg } from "~/utils/downscale-image";
import type { CartItem } from "../domain/cart-types";
import { MAX_CART_LINES, MAX_PHOTO_CHARS, MAX_QUANTITY } from "../domain/cart-types";

const STORAGE_KEY = "bv-storybook-cart";
/**
 * AI covers arrive as large data URLs (~0.5–1 MB). Each is shrunk to ~900px (~150–250 KB) before
 * it's kept, so a full cart fits the browser's storage (~5 MB) and checkout stays well under
 * Vercel's 4.5 MB request limit. Anything still bigger than this is not kept.
 */
const MAX_COVER_CHARS = 700_000;
const SHRINK_ABOVE_CHARS = 300_000;

let persisting = false;

/**
 * The cart: shared across pages with useState and remembered in this browser (localStorage).
 * It loads only after mount (`ready`), so the prerendered HTML and the first client render agree.
 */
export default function useCart() {
  const items = useState<CartItem[]>("sb-cart", () => []);
  const ready = useState("sb-cart-ready", () => false);
  // Prices from admin → Settings (-1 = not set). The server prices the order again at checkout.
  const settings = useStorybookSettings();

  onMounted(() => {
    if (ready.value) return;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) items.value = saved.slice(0, MAX_CART_LINES);
    } catch {
      /* private mode or corrupt data: start empty */
    }
    ready.value = true;
    if (!persisting) {
      persisting = true;
      // A detached scope: the saver must outlive the page that first loaded the cart (a watcher
      // created in a component stops when it unmounts, and later changes were never saved).
      effectScope(true).run(() =>
        watch(
          items,
          (value) => {
            // Full cart first; if the browser's storage is full, keep the books without their
            // covers, then without photos too, rather than saving nothing at all.
            const attempts = [
              value,
              value.map((i) => ({ ...i, coverUrl: undefined })),
              value.map((i) => ({ ...i, coverUrl: undefined, photo: undefined })),
            ];
            for (const attempt of attempts) {
              try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(attempt));
                return;
              } catch {
                /* storage full or blocked: try a lighter copy */
              }
            }
          },
          { deep: true },
        ),
      );
    }
  });

  /** Keeps the cover now (if it already fits), then swaps in a shrunk copy when ready. */
  function keepCover(key: string, url?: string) {
    const isImage = url?.startsWith("data:image/");
    patch(key, { coverUrl: isImage && url!.length <= MAX_COVER_CHARS ? url : undefined });
    if (!isImage || url!.length <= SHRINK_ABOVE_CHARS) return;
    void fetch(url!)
      .then((r) => r.blob())
      .then((blob) => downscaleToJpeg(blob, 900, 0.82))
      .then((small) => {
        if (small && small.length <= MAX_COVER_CHARS) patch(key, { coverUrl: small });
      })
      .catch(() => undefined);
  }
  const patch = (key: string, change: Partial<CartItem>) =>
    (items.value = items.value.map((i) => (i.key === key ? { ...i, ...change } : i)));

  function add(item: Omit<CartItem, "key" | "quantity">): string {
    const key = `${item.bookId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    if (items.value.length < MAX_CART_LINES) {
      items.value = [...items.value, { ...item, coverUrl: undefined, key, quantity: 1 }];
      keepCover(key, item.coverUrl);
    }
    return key;
  }
  const remove = (key: string) => (items.value = items.value.filter((i) => i.key !== key));
  const setQuantity = (key: string, quantity: number) =>
    (items.value = items.value.map((i) =>
      i.key === key
        ? { ...i, quantity: Math.min(MAX_QUANTITY, Math.max(1, Math.round(quantity))) }
        : i,
    ));
  const setCover = (key: string, coverUrl?: string) => keepCover(key, coverUrl);
  /** The child's shrunk photo (utils/downscale-image), sent with the order at checkout. */
  const setPhoto = (key: string, photo: string | null) =>
    (items.value = items.value.map((i) =>
      i.key === key
        ? { ...i, photo: photo && photo.length <= MAX_PHOTO_CHARS ? photo : undefined }
        : i,
    ));
  /** Add or remove the matching colouring book for one line. */
  const setColouring = (key: string, colouring: boolean) =>
    (items.value = items.value.map((i) => (i.key === key ? { ...i, colouring } : i)));
  const clear = () => (items.value = []);
  const count = computed(() => items.value.reduce((n, i) => n + i.quantity, 0));

  return {
    items,
    /** The cart has loaded from this browser AND the prices have arrived. */
    ready: computed(() => ready.value && settings.settled.value),
    /** Prices in naira (-1 = not set), from admin → Settings. */
    pricing: settings.pricing,
    deliveryDays: settings.deliveryDays,
    count,
    add,
    remove,
    setQuantity,
    setCover,
    setPhoto,
    setColouring,
    clear,
  };
}
