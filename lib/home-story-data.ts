import type { ShopCategory, ShopProduct } from "@/lib/shop-data";

/** One product per category first (visual variety), then fill up to `limit`. */
export function pickInspirationProducts(
  categories: ShopCategory[],
  limit = 6
): ShopProduct[] {
  const seen = new Set<string>();
  const out: ShopProduct[] = [];

  for (const cat of categories) {
    const p = cat.products[0];
    if (p && !seen.has(p.id)) {
      seen.add(p.id);
      out.push(p);
      if (out.length >= limit) return out;
    }
  }

  for (const cat of categories) {
    for (let i = 1; i < cat.products.length; i++) {
      const p = cat.products[i];
      if (!seen.has(p.id)) {
        seen.add(p.id);
        out.push(p);
        if (out.length >= limit) return out;
      }
    }
  }

  return out;
}

/** Diverse product images for the community mosaic (round-robin by category). */
export function pickCommunityMosaicImages(
  categories: ShopCategory[],
  limit = 9
): string[] {
  const urls: string[] = [];
  const seenUrl = new Set<string>();
  let round = 0;

  for (;;) {
    let addedThisRound = false;
    for (const cat of categories) {
      const p = cat.products[round];
      if (p?.image && !seenUrl.has(p.image)) {
        seenUrl.add(p.image);
        urls.push(p.image);
        addedThisRound = true;
        if (urls.length >= limit) return urls;
      }
    }
    if (!addedThisRound) break;
    round++;
  }

  return urls;
}
