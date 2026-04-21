import { NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** Call after Stripe redirects back with ?session_id=… Marks order PAID so admin dashboard shows it. */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) {
    return NextResponse.json({ error: "Stripe not configured." }, { status: 503 });
  }

  let body: { sessionId?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
  if (!sessionId) {
    return NextResponse.json({ error: "sessionId required." }, { status: 400 });
  }

  try {
    const stripe = new Stripe(secret);
    const sess = await stripe.checkout.sessions.retrieve(sessionId);
    if (sess.payment_status !== "paid") {
      return NextResponse.json({ ok: false, status: sess.payment_status });
    }

    const orderId = sess.metadata?.orderId;
    if (!orderId) {
      return NextResponse.json({ ok: false, error: "Missing order metadata." }, { status: 400 });
    }

    await prisma.order.updateMany({
      where: { id: orderId, paymentStatus: "PENDING" },
      data: {
        paymentStatus: "PAID",
        status: "CONFIRMED"
      }
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[checkout/verify]", e);
    return NextResponse.json({ error: "Verification failed." }, { status: 500 });
  }
}
