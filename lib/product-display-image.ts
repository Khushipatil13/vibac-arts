import { CATEGORY_COVER_BY_SLUG, DEFAULT_CATEGORY_COVER } from "@/lib/category-cover-images";

const U = (path: string) => `https://images.unsplash.com/${path}?auto=format&fit=crop&w=900&q=82`;

/** Rotating art-supply photos when category is unknown */
const PRODUCT_VISUALS = [
  U("photo-1513364776144-60967b0f800f"),
  U("photo-1513475382583-d06e58bcb0e0"),
  U("photo-1579783902614-a3fb3927b6a5"),
  U("photo-1501349800519-89393d02ac77"),
  U("photo-1460661419201-fd4432b8e74c"),
  U("photo-1525904094556-700f4736c372"),
  U("photo-1544947950-fa07a98d237f"),
  U("photo-1618005182384-a83a8bd57fbe")
];

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Returns a URL that should load in the browser.
 * Replaces seed paths under `/images/prime/` (often missing locally) and empty values.
 */
export function resolveProductDisplayImage(input: {
  image: string | null | undefined;
  categorySlug?: string | null;
  productId?: string | null;
}): string {
  const raw = typeof input.image === "string" ? input.image.trim() : "";
  if (raw && !raw.startsWith("/images/prime/")) {
    return raw;
  }

  const slug = (input.categorySlug ?? "").toLowerCase();
  if (slug && CATEGORY_COVER_BY_SLUG[slug]) {
    return CATEGORY_COVER_BY_SLUG[slug];
  }

  const key = input.productId ?? (slug || "product");
  const idx = hashId(key) % PRODUCT_VISUALS.length;
  return PRODUCT_VISUALS[idx] ?? DEFAULT_CATEGORY_COVER;
}
