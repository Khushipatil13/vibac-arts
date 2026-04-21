import { NextResponse } from "next/server";
import { resolveCustomerCartSession } from "@/lib/cart-server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Merge guest `localStorage` cart (flat productIds) into the signed-in customer's DB cart. */
export async function POST(request: Request) {
  const cart = await resolveCustomerCartSession();
  if (!cart.ok) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  }

  let body: { productIds?: string[] };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const raw = body.productIds;
  if (!Array.isArray(raw) || raw.length === 0) {
    return NextResponse.json({ ok: true, merged: 0 });
  }

  const counts = new Map<string, number>();
  for (const id of raw) {
    if (typeof id !== "string" || !id.trim()) continue;
    const k = id.trim();
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }

  let merged = 0;
  for (const [productId, addQty] of counts) {
    const product = await prisma.product.findFirst({
      where: { id: productId, active: true }
    });
    if (!product) continue;

    const line = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId: cart.userId, productId } }
    });
    const current = line?.quantity ?? 0;
    const next = Math.min(current + addQty, product.stock);
    const toAdd = next - current;
    if (toAdd <= 0) continue;

    await prisma.cartItem.upsert({
      where: { userId_productId: { userId: cart.userId, productId } },
      create: { userId: cart.userId, productId, quantity: toAdd },
      update: { quantity: { increment: toAdd } }
    });
    merged += toAdd;
  }

  return NextResponse.json({ ok: true, merged });
}
