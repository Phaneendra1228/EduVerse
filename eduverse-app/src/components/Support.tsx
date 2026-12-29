"use client";
import { readApi } from "@/lib/readApi";
import { useEffect, useState } from "react";
import Link from '@/components/IntentLink';
type Ticket = {
  _id: string;
  name: string;
  message: string;
  response?: string;
  createdAt: string;
};
export default function Support({ admin = false }: { admin?: boolean }) {
  const [rows, set] = useState<Ticket[]>([]),
    [message, report] = useState("Loading…"),
    [busy, wait] = useState(false),
    [version, reload] = useState(0);
  useEffect(() => {
    let active = true;
    readApi("/api/support" + (admin ? "?admin=1" : ""))
      .then(async (r) => {
        if (!active) return;
        if (!r.ok) {
          report(
            r.status === 401
              ? "Sign in to contact support."
              : "Support unavailable.",
          );
          return;
        }
        const d = await r.json();
        if (active) {
          set(d);
          report("");
        }
      })
      .catch(() => report("Support unavailable."));
    return () => {
      active = false;
    };
  }, [admin, version]);
  function form(id?: string) {
    return (
      <form
        style={{ display: "grid", gap: 10, marginBlock: 14 }}
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget;
          wait(true);
          try {
            const r = await fetch("/api/support", {
              method: id ? "PATCH" : "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                id,
                message: new FormData(f).get("body"),
              }),
            });
            if (!r.ok) throw Error();
            f.reset();
            reload((n) => n + 1);
          } catch {
            report("Unable to save. Please try again.");
          } finally {
            wait(false);
          }
        }}
      >
        <textarea
          name="body"
          aria-label={id ? "Support response" : "Support request"}
          style={{
            padding: 14,
            background: "var(--surface-soft)",
            color: "var(--text-dark)",
            border: "1px solid #8886",
            borderRadius: 12,
          }}
          placeholder={
            id
              ? "Write a response"
              : "Describe the issue. Leave out passwords and payment details."
          }
          required
          maxLength={2000}
        />
        <button className="btn btn-primary" disabled={busy}>
          {id ? "Send response" : "Submit request"}
        </button>
      </form>
    );
  }
  return (
    <section
      className="admin-panel"
      id="support"
      style={{
        scrollMarginTop: 100,
        marginBlock: 24,
        height: "auto",
        overflowWrap: "anywhere",
      }}
    >
      <h3>{admin ? "Support inbox" : "My support requests"}</h3>
      {message && (
        <p role="status">
          {message}{" "}
          {message.startsWith("Sign in") && <Link href="/login">Sign in</Link>}
        </p>
      )}
      {!message.startsWith("Sign in") && !admin && form()}
      {!message && !rows.length && <p>No requests yet.</p>}
      <button
        className="btn btn-secondary"
        onClick={() => reload((n) => n + 1)}
      >
        Refresh requests
      </button>
      {rows.map((t) => (
        <article
          key={t._id}
          style={{
            marginTop: 16,
            padding: 16,
            border: "1px solid #8885",
            borderRadius: 12,
          }}
        >
          <strong>
            {t.name} · {new Date(t.createdAt).toLocaleString()}
          </strong>
          <p>{t.message}</p>
          {t.response ? (
            <p>
              <strong>Support reply</strong> {t.response}
            </p>
          ) : admin ? (
            form(t._id)
          ) : (
            <small>Awaiting a reply</small>
          )}
        </article>
      ))}
    </section>
  );
}
