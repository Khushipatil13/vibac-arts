export type CatalogCategory = {
  name: string;
  slug: string;
  productCount: number;
};

export type CatalogProduct = {
  id: string;
  name: string;
  slug: string;
  category: string;
  categorySlug: string;
  price: number;
  image: string;
  stock: number;
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const CATEGORIES: CatalogCategory[] = [
  { name: "Art Essentials & Tools", slug: slugify("Art Essentials & Tools"), productCount: 10 },
  { name: "Art Kits", slug: slugify("Art Kits"), productCount: 2 },
  { name: "Books", slug: slugify("Books"), productCount: 14 },
  { name: "Brush", slug: slugify("Brush"), productCount: 13 },
  { name: "Candle Making", slug: slugify("Candle Making"), productCount: 31 },
  { name: "Canvas", slug: slugify("Canvas"), productCount: 18 },
  { name: "Colour", slug: slugify("Colour"), productCount: 14 },
  { name: "Colours", slug: slugify("Colours"), productCount: 42 },
  { name: "Craft", slug: slugify("Craft"), productCount: 28 },
  { name: "Eco-Cork", slug: slugify("Eco-Cork"), productCount: 26 },
  { name: "Engineering", slug: slugify("Engineering"), productCount: 2 },
  { name: "Hamper Needs", slug: slugify("Hamper Needs"), productCount: 2 },
  { name: "Journal", slug: slugify("Journal"), productCount: 17 },
  { name: "Macrame Art", slug: slugify("Macrame Art"), productCount: 1 },
  { name: "MDF Base", slug: slugify("MDF Base"), productCount: 10 },
  { name: "Medium", slug: slugify("Medium"), productCount: 2 },
  { name: "Mediums", slug: slugify("Mediums"), productCount: 1 },
  { name: "Papers & Card Sheets", slug: slugify("Papers & Card Sheets"), productCount: 23 },
  { name: "Pen & Marker", slug: slugify("Pen & Marker"), productCount: 6 },
  { name: "Pencils", slug: slugify("Pencils"), productCount: 9 },
  { name: "Quilling Art", slug: slugify("Quilling Art"), productCount: 29 },
  { name: "Resin Art", slug: slugify("Resin Art"), productCount: 70 },
  { name: "Sketching Essentials", slug: slugify("Sketching Essentials"), productCount: 14 },
  { name: "Storage", slug: slugify("Storage"), productCount: 7 }
];

export const PRODUCTS: CatalogProduct[] = CATEGORIES.flatMap((category) =>
  Array.from({ length: category.productCount }, (_, index) => {
    const sequence = index + 1;
    return {
      id: `${category.slug}-${sequence}`,
      name: `${category.name} Item ${sequence}`,
      slug: `${category.slug}-${sequence}`,
      category: category.name,
      categorySlug: category.slug,
      price: Number((199 + ((index * 37) % 1200)).toFixed(2)),
      image: `/images/prime/ezgif-frame-${String(((index % 142) + 1)).padStart(3, "0")}.jpg`,
      stock: 5 + (index % 24)
    };
  })
);

export const totalProducts = PRODUCTS.length;
