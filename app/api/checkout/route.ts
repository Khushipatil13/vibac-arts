import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { resolveCustomerCartSession } from "@/lib/cart-server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function orderNumber() {
  const t = Date.now().toString(36).toUpperCase();
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `VA-${t}-${r}`;
}

/** Real Stripe checkout only when a non-placeholder secret is set. */
function isStripeConfigured(): boolean {
  const s = (process.env.STRIPE_SECRET_KEY ?? "").trim();
  if (!s) return false;
  const low = s.toLowerCase();
  if (low.includes("replace") || low.includes("your_") || low.includes("xxx")) return false;
  return true;
}

export async function POST() {
  const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  const cart = await resolveCustomerCartSession();
  if (!cart.ok) {
    return NextResponse.json({ error: "Sign in as a customer to checkout." }, { status: 401 });
  }

  try {
    if (!isStripeConfigured()) {
      const order = await prisma.$transaction(async (tx) => {
        const lines = await tx.cartItem.findMany({
          where: { userId: cart.userId },
          include: { product: true }
        });

        if (lines.length === 0) {
          throw new Error("EMPTY_CART");
        }

        let subtotal = 0;
        for (const l of lines) {
          subtotal += Number(l.product.price) * l.quantity;
        }

        const ord = await tx.order.create({
          data: {
            orderNumber: orderNumber(),
            userId: cart.userId,
            subtotal: new Prisma.Decimal(subtotal),
            total: new Prisma.Decimal(subtotal),
            status: "CONFIRMED",
            paymentStatus: "PAID",
            items: {
              create: lines.map((l) => ({
                productId: l.productId,
                quantity: l.quantity,
                unitPrice: l.product.price,
                lineTotal: new Prisma.Decimal(Number(l.product.price) * l.quantity)
              }))
            }
          }
        });

        await tx.cartItem.deleteMany({ where: { userId: cart.userId } });
        return ord;
      });

      const q = new URLSearchParams({
        orderPlaced: "1",
        orderNumber: order.orderNumber
      });
      return NextResponse.json({ url: `${baseUrl}/shop?${q.toString()}` });
    }

    const secret = process.env.STRIPE_SECRET_KEY!;

    const { order, lineRows } = await prisma.$transaction(async (tx) => {
      const lines = await tx.cartItem.findMany({
        where: { userId: cart.userId },
        include: { product: true }
      });

      if (lines.length === 0) {
        throw new Error("EMPTY_CART");
      }

      let subtotal = 0;
      for (const l of lines) {
        subtotal += Number(l.product.price) * l.quantity;
      }

      const ord = await tx.order.create({
        data: {
          orderNumber: orderNumber(),
          userId: cart.userId,
          subtotal: new Prisma.Decimal(subtotal),
          total: new Prisma.Decimal(subtotal),
          status: "PENDING",
          paymentStatus: "PENDING",
          items: {
            create: lines.map((l) => ({
              productId: l.productId,
              quantity: l.quantity,
              unitPrice: l.product.price,
              lineTotal: new Prisma.Decimal(Number(l.product.price) * l.quantity)
            }))
          }
        }
      });

      await tx.cartItem.deleteMany({ where: { userId: cart.userId } });

      return { order: ord, lineRows: lines };
    });

    try {
      const stripe = new Stripe(secret);
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: lineRows.map((l) => ({
          price_data: {
            currency: "inr",
            unit_amount: Math.round(Number(l.product.price) * 100),
            product_data: { name: l.product.name }
          },
          quantity: l.quantity
        })),
        success_url: `${baseUrl}/shop?payment=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/cart?payment=cancelled`,
        metadata: { orderId: order.id }
      });

      await prisma.order.update({
        where: { id: order.id },
        data: { stripeSession: session.id }
      });

      return NextResponse.json({ url: session.url });
    } catch (stripeErr) {
      await prisma.$transaction(async (tx) => {
        await tx.orderItem.deleteMany({ where: { orderId: order.id } });
        await tx.order.delete({ where: { id: order.id } });
        for (const l of lineRows) {
          await tx.cartItem.upsert({
            where: {
              userId_productId: { userId: cart.userId, productId: l.productId }
            },
            create: {
              userId: cart.userId,
              productId: l.productId,
              quantity: l.quantity
            },
            update: { quantity: { increment: l.quantity } }
          });
        }
      });
      throw stripeErr;
    }
  } catch (e) {
    if (e instanceof Error && e.message === "EMPTY_CART") {
      return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
    }
    console.error("[checkout]", e);
    return NextResponse.json({ error: "Could not start checkout." }, { status: 500 });
  }
}
