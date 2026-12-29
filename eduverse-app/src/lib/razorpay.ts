import { createHmac, timingSafeEqual } from "node:crypto";

function fail(error: string, status = 400) {
  return Response.json({ error }, { status });
}

// Only a verified live payment returns null to permit enrollment.
export async function checkout(
  course: string,
  buyer: string,
  price: number,
  action: unknown,
  payment?: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  },
) {
  const key = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  const test = key?.startsWith("rzp_test_");
  const enabled = !!(
    key &&
    secret &&
    (test ||
      (key.startsWith("rzp_live_") && process.env.RAZORPAY_LIVE === "true"))
  );
  const base = Math.round(price * 100);
  const amount = base + Math.round(base * 0.18);
  if (!Number.isSafeInteger(amount) || base <= 0)
    return fail("Invalid course price");
  if (action === "quote") return Response.json({ enabled, test, base, amount });
  if (action !== "order" && action !== "verify")
    return fail("Payment required", 402);
  if (!enabled || !secret) return fail("Checkout is unavailable", 503);

  async function api(path: string, body?: object) {
    const res = await fetch("https://api.razorpay.com/v1/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization:
          "Basic " + Buffer.from(key + ":" + secret).toString("base64"),
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error("Gateway unavailable");
    return res.json();
  }
  try {
    if (action === "order") {
      const order = await api("orders", {
        amount,
        currency: "INR",
        notes: { course, buyer },
      });
      return Response.json({ key, amount, order_id: order.id, test });
    }
    const {
      razorpay_order_id: id,
      razorpay_payment_id: pid,
      razorpay_signature: sig,
    } = payment || {};
    if (
      typeof id !== "string" ||
      !/^order_[a-zA-Z0-9]+$/.test(id) ||
      typeof pid !== "string" ||
      !/^pay_[a-zA-Z0-9]+$/.test(pid) ||
      typeof sig !== "string" ||
      !/^[a-f0-9]{64}$/.test(sig)
    )
      return fail("Invalid payment response");
    const expected = createHmac("sha256", secret)
      .update(id + "|" + pid)
      .digest();
    if (!timingSafeEqual(expected, Buffer.from(sig, "hex")))
      return fail("Invalid payment signature", 403);
    const [order, paid] = await Promise.all([
      api("orders/" + id),
      api("payments/" + pid),
    ]);
    if (
      order.id !== id ||
      order.notes?.course !== course ||
      order.notes?.buyer !== buyer ||
      order.amount !== amount ||
      order.currency !== "INR" ||
      paid.id !== pid ||
      paid.order_id !== id ||
      paid.amount !== amount ||
      paid.currency !== "INR" ||
      paid.status !== "captured" ||
      paid.amount_refunded !== 0
    )
      return fail(
        "Could not confirm payment. Keep your payment ID and contact support before paying again.",
        409,
      );
    return test ? Response.json({ test: true }) : null;
  } catch {
    return fail(
      "Razorpay unavailable. If charged, contact support before retrying.",
      502,
    );
  }
}
