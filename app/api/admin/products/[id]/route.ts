import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import { revalidateCatalogPaths } from "@/lib/revalidate-catalog";

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = context.params;

  let body: { stock?: number; active?: boolean };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const data: { stock?: number; active?: boolean } = {};
  if (body.stock !== undefined) {
    const s = Number(body.stock);
    if (!Number.isInteger(s) || s < 0) {
      return NextResponse.json({ error: "Stock must be a non-negative integer." }, { status: 400 });
    }
    data.stock = s;
  }
  if (typeof body.active === "boolean") {
    data.active = body.active;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
  }

  const updated = await prisma.product.update({
    where: { id },
    data
  });

  revalidateCatalogPaths();

  return NextResponse.json({
    product: {
      id: updated.id,
      stock: updated.stock,
      active: updated.active
    }
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = context.params;

  const product = await prisma.product.findUnique({
    where: { id },
    include: { _count: { select: { orderItems: true } } }
  });

  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  if (product._count.orderItems > 0) {
    const hidden = await prisma.product.update({
      where: { id },
      data: { active: false }
    });
    revalidateCatalogPaths();
    return NextResponse.json({
      ok: true,
      deactivated: true,
      message: "Product has order history; it was hidden from the shop instead of deleted."
    });
  }

  await prisma.$transaction(async (tx) => {
    await tx.product.delete({ where: { id } });
    await tx.category.update({
      where: { id: product.categoryId },
      data: { productCount: { decrement: 1 } }
    });
  });

  revalidateCatalogPaths();

  return NextResponse.json({ ok: true, deleted: true });
}
