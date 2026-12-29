"use client";
import { readApi } from "@/lib/readApi";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from '@/components/IntentLink';
import Script from "next/script";

const money = (p: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    p / 100,
  );
type Quote = { amount: number; base: number; enabled: boolean; test: boolean };
type Gateway = new (options: object) => { open: () => void };
async function request(courseId: string, action: string, payment?: unknown) {
  const res = await fetch("/api/users/enroll", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ courseId, action, payment }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Checkout unavailable");
  return data;
}

export default function CheckoutPage() {
  const { id } = useParams<{ id: string }>();
  const { status } = useSession();
  const router = useRouter();
  const [quote, setQuote] = useState<Quote>();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const dashboard = "/dashboard#enrolled-courses";
  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    if (status !== "authenticated") return;
    let active = true;
    setQuote(undefined);
    setMessage("");
    setTitle("");
    Promise.all([
      request(id, "quote"),
      readApi("/api/courses").then((r) => r.json()),
    ])
      .then(([q, list]) => {
        if (!active) return;
        if (q.enrolled) return router.replace(dashboard);
        const course = list.find((c: { _id: string }) => c._id === id);
        if (!course) throw new Error();
        setTitle(course.title);
        setQuote(q);
      })
      .catch(() => {
        if (active)
          setMessage("Checkout is unavailable for this course right now.");
      });
    return () => {
      active = false;
    };
  }, [id, status, router]);
  async function pay() {
    setBusy(true);
    setMessage("");
    try {
      const Razorpay = (window as Window & { Razorpay?: Gateway }).Razorpay;
      if (!Razorpay) throw new Error("Reload to reconnect to Razorpay.");
      const order = await request(id, "order");
      if (order.enrolled) return router.replace(dashboard);
      if (order.amount !== quote?.amount || order.test !== quote?.test)
        throw new Error("Checkout changed. Reload to review the total.");
      new Razorpay({
        key: order.key,
        amount: order.amount,
        order_id: order.order_id,
        currency: "INR",
        name: "EduVerse",
        description: title,
        theme: { color: "#6c5ce7" },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (payment: { razorpay_payment_id: string }) => {
          try {
            const result = await request(id, "verify", payment);
            if (result.test) {
              setMessage(
                "Test payment verified. No money was charged and no enrollment was created.",
              );
              setQuote(undefined);
            } else router.replace(dashboard);
          } catch {
            setMessage(
              "Payment confirmation pending. Save this ID and contact support before retrying: " +
                payment.razorpay_payment_id,
            );
            setQuote(undefined);
          }
        },
      }).open();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Checkout unavailable");
      setBusy(false);
    }
  }
  return (
    <main style={{ minHeight: "80vh", padding: "140px 20px 70px" }}>
      <section
        style={{
          maxWidth: 500,
          margin: "auto",
          padding: "2rem",
          background: "var(--bg-card)",
          color: "var(--text-primary)",
          borderRadius: 24,
          border: "1px solid #8885",
          display: "grid",
          gap: 20,
        }}
      >
        <Link href="/courses">Back to courses</Link>
        <h1>Course checkout</h1>
        {title && <h2>{title}</h2>}
        {message && <p role="status">{message}</p>}
        {!message && !quote && <p>Checking availability…</p>}
        {quote && (
          <>
            {["Course price", "GST (18%)", "Total"].map((label, i) => (
              <div
                key={label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontWeight: i === 2 ? 700 : 400,
                }}
              >
                {label}
                <span>
                  {money(
                    [quote.base, quote.amount - quote.base, quote.amount][i],
                  )}
                </span>
              </div>
            ))}
            {!quote.enabled ? (
              <p>
                Payments are currently unavailable. Please check back later.
              </p>
            ) : (
              <>
                <Script
                  src="https://checkout.razorpay.com/v1/checkout.js"
                  onReady={() => setReady(true)}
                  onError={() =>
                    setMessage("Razorpay could not load. Please reload.")
                  }
                />
                {quote.test && (
                  <strong>
                    Test mode only. Use test details. This will not enroll you.
                  </strong>
                )}
                <button
                  className="btn btn-primary"
                  disabled={busy || !ready}
                  onClick={pay}
                >
                  {busy
                    ? "Processing…"
                    : quote.test
                      ? "Test Razorpay checkout"
                      : "Pay " + money(quote.amount)}
                </button>
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}
