import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getAdminSession } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import { revalidateCatalogPaths } from "@/lib/revalidate-catalog";
import { uniqueProductSlug } from "@/lib/unique-slug";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    name?: string;
    categoryId?: string;
    price?: number;
    stock?: number;
    image?: string | null;
    description?: string | null;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const categoryId = typeof body.categoryId === "string" ? body.categoryId.trim() : "";
  const priceNum = Number(body.price);
  const stockNum = body.stock !== undefined && body.stock !== null ? Number(body.stock) : 0;

  if (!name || name.length > 200) {
    return NextResponse.json({ error: "Product name is required (max 200 characters)." }, { status: 400 });
  }
  if (!categoryId) {
    return NextResponse.json({ error: "Category is required." }, { status: 400 });
  }
  if (!Number.isFinite(priceNum) || priceNum < 0) {
    return NextResponse.json({ error: "Valid price is required." }, { status: 400 });
  }
  if (!Number.isInteger(stockNum) || stockNum < 0) {
    return NextResponse.json({ error: "Stock must be a non-negative integer." }, { status: 400 });
  }

  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) {
    return NextResponse.json({ error: "Category not found." }, { status: 404 });
  }

  const slug = await uniqueProductSlug(name);
  const image =
    typeof body.image === "string" && body.image.trim() ? body.image.trim().slice(0, 500) : null;
  const description =
    typeof body.description === "string" && body.description.trim()
      ? body.description.trim().slice(0, 2000)
      : null;

  try {
    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          name,
          slug,
          categoryId,
          price: priceNum,
          stock: stockNum,
          image,
          description,
          active: true
        }
      });
      await tx.category.update({
        where: { id: categoryId },
        data: { productCount: { increment: 1 } }
      });
      return p;
    });

    revalidateCatalogPaths();

    return NextResponse.json({
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: Number(product.price),
        stock: product.stock,
        categoryId: product.categoryId
      }
    });
  } catch (e) {
    console.error("[admin/products POST]", e);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return NextResponse.json(
        { error: "A product with this name or slug already exists." },
        { status: 409 }
      );
    }
    const msg = e instanceof Error ? e.message : "Database error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
