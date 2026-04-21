/**
 * Thematic cover art for storefront categories. Uses Unsplash (hotlink-safe URLs).
 * Prefer DB `Category.image` when set in admin; this map fills gaps by slug / keywords.
 */
const U = (path: string) => `https://images.unsplash.com/${path}?auto=format&fit=crop&w=1400&q=82`;

/** Curated by catalog seed slugs (see `lib/catalog.ts` slugify). */
export const CATEGORY_COVER_BY_SLUG: Record<string, string> = {
  "art-essentials-and-tools": U("photo-1513364776144-60967b0f800f"),
  "art-kits": U("photo-1517336714731-489689fd1ca8"),
  books: U("photo-1544947950-fa07a98d237f"),
  brush: U("photo-1513475382583-d06e58bcb0e0"),
  "candle-making": U("photo-1602608541794-0aaacbdd1ef8"),
  canvas: U("photo-1460661419201-fd4432b8e74c"),
  colour: U("photo-1525904094556-700f4736c372"),
  colours: U("photo-1579783902614-a3fb3927b6a5"),
  craft: U("photo-1452860606245-08befc0ff44b"),
  "eco-cork": U("photo-1518184988957-b2b08190a374"),
  engineering: U("photo-1581094794329-c8112a89af12"),
  "hamper-needs": U("photo-1513885535751-8b9238bd345a"),
  journal: U("photo-1517841905240-472988babdf9"),
  "macrame-art": U("photo-1615529182902-425efe0114ab"),
  "mdf-base": U("photo-1558618666-fcd25c85cd64"),
  medium: U("photo-1579783483458-83e0215d7ee3"),
  mediums: U("photo-1579783902614-a3fb3927b6a5"),
  "papers-and-card-sheets": U("photo-1588669635109-5fb85c9b6c81"),
  "pen-and-marker": U("photo-1561622067-0320791d05f1"),
  pencils: U("photo-1501349800519-89393d02ac77"),
  "quilling-art": U("photo-1513542789411-b6a5d4f31634"),
  "resin-art": U("photo-1618005182384-a83a8bd57fbe"),
  "sketching-essentials": U("photo-1501349800519-89393d02ac77"),
  storage: U("photo-1586023492125-27b2c045efd7")
};

const KEYWORD_COVER: { test: RegExp; url: string }[] = [
  { test: /resin|epoxy|pour/i, url: CATEGORY_COVER_BY_SLUG["resin-art"] },
  { test: /sketch|pencil|charcoal|drawing/i, url: CATEGORY_COVER_BY_SLUG["sketching-essentials"] },
  { test: /book/i, url: CATEGORY_COVER_BY_SLUG.books },
  { test: /brush/i, url: CATEGORY_COVER_BY_SLUG.brush },
  { test: /canvas/i, url: CATEGORY_COVER_BY_SLUG.canvas },
  { test: /candle/i, url: CATEGORY_COVER_BY_SLUG["candle-making"] },
  { test: /colour|color|pigment|paint tube/i, url: CATEGORY_COVER_BY_SLUG.colours },
  { test: /quill/i, url: CATEGORY_COVER_BY_SLUG["quilling-art"] },
  { test: /macrame|fiber|textile/i, url: CATEGORY_COVER_BY_SLUG["macrame-art"] },
  { test: /journal|notebook|diary/i, url: CATEGORY_COVER_BY_SLUG.journal },
  { test: /pen|marker/i, url: CATEGORY_COVER_BY_SLUG["pen-and-marker"] },
  { test: /paper|card sheet/i, url: CATEGORY_COVER_BY_SLUG["papers-and-card-sheets"] },
  { test: /kit/i, url: CATEGORY_COVER_BY_SLUG["art-kits"] },
  { test: /craft|diy/i, url: CATEGORY_COVER_BY_SLUG.craft },
  { test: /storage|organ/i, url: CATEGORY_COVER_BY_SLUG.storage },
  { test: /cork|eco/i, url: CATEGORY_COVER_BY_SLUG["eco-cork"] },
  { test: /mdf|wood\s*base/i, url: CATEGORY_COVER_BY_SLUG["mdf-base"] },
  { test: /medium/i, url: CATEGORY_COVER_BY_SLUG.medium },
  { test: /essential|tool/i, url: CATEGORY_COVER_BY_SLUG["art-essentials-and-tools"] }
];

/** Fallback when nothing matches (abstract gallery wall). */
export const DEFAULT_CATEGORY_COVER = U("photo-1579783902614-a3fb3927b6a5");

export function resolveCategoryCoverImage(input: {
  slug: string;
  name: string;
  image?: string | null;
  products: { image: string | null }[];
}): string {
  const trimmed = typeof input.image === "string" ? input.image.trim() : "";
  if (trimmed) return trimmed;

  const slug = input.slug.toLowerCase();
  if (CATEGORY_COVER_BY_SLUG[slug]) {
    return CATEGORY_COVER_BY_SLUG[slug];
  }

  const hay = `${input.name} ${input.slug}`.toLowerCase();
  for (const { test, url } of KEYWORD_COVER) {
    if (test.test(hay)) return url;
  }

  const fromProduct = input.products.map((p) => p.image).find(Boolean);
  if (fromProduct) return fromProduct;

  return DEFAULT_CATEGORY_COVER;
}
