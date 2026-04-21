import { prisma } from "@/lib/prisma";
import { resolveCategoryCoverImage } from "@/lib/category-cover-images";
import { resolveProductDisplayImage } from "@/lib/product-display-image";

export type ShopProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  /** Always a resolvable display URL */
  image: string;
  stock: number;
  category: string;
  categorySlug: string;
};

export type ShopCategory = {
  name: string;
  slug: string;
  productCount: number;
  /** Hero image for browse UI: admin `Category.image` or curated / product fallback. */
  coverImage: string;
  products: ShopProduct[];
};

export async function getShopCatalog(): Promise<{
  categories: ShopCategory[];
  totalProducts: number;
}> {
  try {
    const rows = await prisma.category.findMany({
      where: { visible: true },
      orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
      include: {
        products: {
          where: { active: true },
          orderBy: { name: "asc" }
        }
      }
    });

    const categories: ShopCategory[] = rows.map((c) => {
    const products: ShopProduct[] = c.products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: Number(p.price),
      image: resolveProductDisplayImage({
        image: p.image,
        categorySlug: c.slug,
        productId: p.id
      }),
      stock: p.stock,
      category: c.name,
      categorySlug: c.slug
    }));
    const coverImage = resolveCategoryCoverImage({
      slug: c.slug,
      name: c.name,
      image: c.image,
      products
    });
    return {
      name: c.name,
      slug: c.slug,
      productCount: products.length,
      coverImage,
      products
    };
  });

    const totalProducts = categories.reduce((n, c) => n + c.products.length, 0);

    return { categories, totalProducts };
  } catch (e) {
    console.error("[getShopCatalog] Database unavailable — returning empty catalog.", e);
    return { categories: [], totalProducts: 0 };
  }
}
