import { createHmac, timingSafeEqual } from "node:crypto";
import connect from "@/lib/mongodb";
import { User } from "@/models/User";
import { Course } from "@/models/Course";
import { grantCourse } from "@/lib/enrollment";
export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET,
    key = process.env.RAZORPAY_KEY_ID,
    password = process.env.RAZORPAY_KEY_SECRET;
  const reply = (status: number) => new Response(null, { status });
  if (!secret || !key || !password) return reply(503);
  const raw = await req.text(),
    sig = req.headers.get("x-razorpay-signature") || "";
  if (
    !/^[a-f0-9]{64}$/.test(sig) ||
    !timingSafeEqual(
      createHmac("sha256", secret).update(raw).digest(),
      Buffer.from(sig, "hex"),
    )
  )
    return reply(403);
  try {
    const event = JSON.parse(raw);
    if (!["payment.captured", "order.paid"].includes(event.event))
      return reply(204);
    if (!key.startsWith("rzp_live_") || process.env.RAZORPAY_LIVE !== "true")
      return reply(204);
    const id = event.payload?.payment?.entity?.id;
    if (typeof id !== "string" || !/^pay_[a-zA-Z0-9]+$/.test(id))
      return reply(400);
    async function get(path: string) {
      const r = await fetch("https://api.razorpay.com/v1/" + path, {
        headers: {
          Authorization:
            "Basic " + Buffer.from(key + ":" + password).toString("base64"),
        },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) throw Error();
      return r.json();
    }
    const paid = await get("payments/" + id);
    if (
      paid.id !== id ||
      paid.status !== "captured" ||
      paid.amount_refunded !== 0 ||
      paid.currency !== "INR" ||
      !/^order_[a-zA-Z0-9]+$/.test(paid.order_id)
    )
      return reply(409);
    const order = await get("orders/" + paid.order_id);
    const { course, buyer } = order.notes || {};
    if (
      ![course, buyer].every(
        (v) => typeof v === "string" && /^[a-f0-9]{24}$/.test(v),
      )
    )
      return reply(204);
    if (
      order.id !== paid.order_id ||
      order.amount !== paid.amount ||
      order.currency !== "INR"
    )
      return reply(409);
    await connect();
    const [c, u] = await Promise.all([
      Course.findById(course).select("price"),
      User.findById(buyer).select("_id"),
    ]);
    if (!c || !u) return reply(409);
    const base = Math.round(c.price * 100);
    if (base <= 0 || base + Math.round(base * 0.18) !== paid.amount)
      return reply(409);
    const result = await grantCourse(u._id, c._id, paid.amount, id);
    return reply(result ? 204 : 409);
  } catch {
    return reply(503);
  }
}
