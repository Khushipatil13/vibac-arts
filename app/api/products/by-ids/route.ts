import { NextResponse } from "next/server";
import type { CartLineProduct } from "@/lib/cart-types";
import { prisma } from "@/lib/prisma";
import { resolveProductDisplayImage } from "@/lib/product-display-image";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("ids");
  if (!raw) {
    return NextResponse.json({ products: [] as CartLineProduct[] });
  }

  const ids = raw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  if (ids.length === 0) {
    return NextResponse.json({ products: [] as CartLineProduct[] });
  }

  const rows = await prisma.product.findMany({
    where: { id: { in: ids }, active: true },
    include: { category: { select: { name: true, slug: true } } }
  });

  const byId = new Map(rows.map((p) => [p.id, p]));

  const products: CartLineProduct[] = ids
    .map((id) => {
      const p = byId.get(id);
      if (!p) return null;
      return {
        id: p.id,
        name: p.name,
        price: Number(p.price),
        category: p.category.name,
        image: resolveProductDisplayImage({
          image: p.image,
          categorySlug: p.category.slug,
          productId: p.id
        })
      };
    })
    .filter((x): x is CartLineProduct => x !== null);

  return NextResponse.json({ products });
}
