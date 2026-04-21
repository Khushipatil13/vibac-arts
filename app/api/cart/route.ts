import { NextResponse } from "next/server";
import { resolveCustomerCartSession } from "@/lib/cart-server";
import { prisma } from "@/lib/prisma";
import { resolveProductDisplayImage } from "@/lib/product-display-image";

export const dynamic = "force-dynamic";

export async function GET() {
  const cart = await resolveCustomerCartSession();
  if (!cart.ok) {
    return NextResponse.json({ items: [], totalQuantity: 0, ok: false as const });
  }

  const rows = await prisma.cartItem.findMany({
    where: { userId: cart.userId },
    include: {
      product: {
        include: { category: { select: { name: true, slug: true } } }
      }
    },
    orderBy: { updatedAt: "desc" }
  });

  const items = rows.map((r) => ({
    id: r.id,
    productId: r.productId,
    quantity: r.quantity,
    product: {
      id: r.product.id,
      name: r.product.name,
      price: Number(r.product.price),
      category: r.product.category.name,
      image: resolveProductDisplayImage({
        image: r.product.image,
        categorySlug: r.product.category.slug,
        productId: r.product.id
      })
    }
  }));

  const totalQuantity = items.reduce((s, i) => s + i.quantity, 0);

  return NextResponse.json({ ok: true as const, items, totalQuantity });
}

export async function POST(request: Request) {
  const cart = await resolveCustomerCartSession();
  if (!cart.ok) {
    return NextResponse.json({ error: "Sign in as a customer to use the cart." }, { status: 401 });
  }

  let body: { productId?: string; delta?: number };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const productId = typeof body.productId === "string" ? body.productId.trim() : "";
  const delta = body.delta;
  if (!productId || (delta !== 1 && delta !== -1)) {
    return NextResponse.json({ error: "productId and delta (+1 or -1) required." }, { status: 400 });
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, active: true }
  });
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const line = await prisma.cartItem.findUnique({
    where: { userId_productId: { userId: cart.userId, productId } }
  });

  if (delta === 1) {
    const nextQty = (line?.quantity ?? 0) + 1;
    if (nextQty > product.stock) {
      return NextResponse.json({ error: "Not enough stock." }, { status: 409 });
    }
    await prisma.cartItem.upsert({
      where: { userId_productId: { userId: cart.userId, productId } },
      create: { userId: cart.userId, productId, quantity: 1 },
      update: { quantity: { increment: 1 } }
    });
  } else {
    if (!line || line.quantity < 1) {
      return NextResponse.json({ error: "Nothing to remove." }, { status: 400 });
    }
    if (line.quantity <= 1) {
      await prisma.cartItem.delete({ where: { id: line.id } });
    } else {
      await prisma.cartItem.update({
        where: { id: line.id },
        data: { quantity: { decrement: 1 } }
      });
    }
  }

  return NextResponse.json({ ok: true });
}
