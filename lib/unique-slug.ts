import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";

export async function uniqueCategorySlug(name: string): Promise<string> {
  const base = slugify(name) || "category";
  let slug = base;
  let i = 0;
  while (await prisma.category.findUnique({ where: { slug } })) {
    i += 1;
    slug = `${base}-${i}`;
  }
  return slug;
}

export async function uniqueProductSlug(name: string): Promise<string> {
  const base = slugify(name) || "product";
  let slug = base;
  let i = 0;
  while (await prisma.product.findUnique({ where: { slug } })) {
    i += 1;
    slug = `${base}-${i}`;
  }
  return slug;
}
