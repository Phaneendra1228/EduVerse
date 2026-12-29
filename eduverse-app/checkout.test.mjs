import { checkout } from "./src/lib/razorpay.ts";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
const env = process.env;
delete env.RAZORPAY_LIVE;
delete env.RAZORPAY_KEY_ID;
const run = (action, p) => checkout("c", "b", 100, action, p);
assert.equal((await run()).status, 402);
assert.equal((await run("order")).status, 503);
env.RAZORPAY_KEY_SECRET = "fixture";
env.RAZORPAY_KEY_ID = "rzp_test_fixture";
const order = {
  id: "order_1",
  amount: 11800,
  currency: "INR",
  notes: { buyer: "b", course: "c" },
};
const paid = {
  id: "pay_1",
  order_id: order.id,
  status: "captured",
  amount: 11800,
  currency: "INR",
  amount_refunded: 0,
};
global.fetch = async (url, opts) => {
  if (opts.body)
    assert.deepEqual(JSON.parse(opts.body), {
      amount: 11800,
      currency: "INR",
      notes: order.notes,
    });
  return Response.json(url.includes("orders") ? order : paid);
};
assert.equal((await (await run("order")).json()).order_id, order.id);
const p = {
  razorpay_payment_id: paid.id,
  razorpay_order_id: order.id,
  razorpay_signature: createHmac("sha256", "fixture")
    .update("order_1|pay_1")
    .digest("hex"),
};
assert.equal(
  (await run("verify", { ...p, razorpay_signature: "0".repeat(64) })).status,
  403,
);
assert.equal((await (await run("verify", p)).json()).test, true);
env.RAZORPAY_KEY_ID = "rzp_live_fixture";
assert.equal((await run("verify", p)).status, 503);
env.RAZORPAY_LIVE = "true";
assert.equal(await run("verify", p), null);
order.notes.buyer = "other";
assert.equal((await run("verify", p)).status, 409);
order.notes.buyer = "b";
paid.status = "authorized";
assert.equal((await run("verify", p)).status, 409);
paid.status = "captured";
paid.amount = 1;
assert.equal((await run("verify", p)).status, 409);
console.log("Checkout checks passed");
