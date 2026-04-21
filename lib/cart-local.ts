/** Browser cart: product id list (duplicates = quantity). */
export const VIBAC_CART_KEY = "vibac-cart";

export const CART_CHANGED_EVENT = "vibac-cart-changed";

/** Fired after server cart API mutates (navbar + shop sync to DB cart). */
export const SERVER_CART_CHANGED_EVENT = "vibac-server-cart-changed";

function normalizeToIdArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((x): x is string => typeof x === "string" && x.length > 0);
}

export function readCartIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(VIBAC_CART_KEY) ?? "[]") as unknown;
    return normalizeToIdArray(parsed);
  } catch {
    return [];
  }
}

/** Total line items (sum of quantities). */
export function cartLineCount(): number {
  return readCartIds().length;
}

export function countForProduct(productId: string): number {
  return readCartIds().filter((id) => id === productId).length;
}

export function writeCartIds(ids: string[]): void {
  window.localStorage.setItem(VIBAC_CART_KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event(CART_CHANGED_EVENT));
}

export function pushProductToCart(productId: string, maxStock?: number): void {
  const current = readCartIds();
  if (maxStock !== undefined) {
    const n = current.filter((id) => id === productId).length;
    if (n >= maxStock) return;
  }
  current.push(productId);
  writeCartIds(current);
}

export function removeOneProductFromCart(productId: string): void {
  const current = readCartIds();
  const idx = current.lastIndexOf(productId);
  if (idx === -1) return;
  current.splice(idx, 1);
  writeCartIds(current);
}
