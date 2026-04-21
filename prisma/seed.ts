import { PrismaClient } from "@prisma/client";
import { CATEGORIES, PRODUCTS } from "../lib/catalog";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.category.count();
  if (existing > 0) {
    console.log("Database already has categories — skipping seed.");
    return;
  }

  const slugToCategoryId = new Map<string, string>();

  for (const c of CATEGORIES) {
    const row = await prisma.category.create({
      data: {
        name: c.name,
        slug: c.slug,
        productCount: c.productCount
      }
    });
    slugToCategoryId.set(c.slug, row.id);
  }

  for (const p of PRODUCTS) {
    const categoryId = slugToCategoryId.get(p.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category for slug: ${p.categorySlug}`);
    }
    await prisma.product.create({
      data: {
        id: p.id,
        name: p.name,
        slug: p.slug,
        categoryId,
        price: p.price,
        stock: p.stock,
        image: p.image,
        active: true
      }
    });
  }

  console.log(`Seeded ${CATEGORIES.length} categories and ${PRODUCTS.length} products.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
