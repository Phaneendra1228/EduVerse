"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import Link from '@/components/IntentLink';
type Reply = { author?: string; user?: { name: string }; content: string };
export default function Replies({
  id,
  replies = [],
  course = false,
}: {
  id: string;
  replies?: Reply[];
  course?: boolean;
}) {
  const { data } = useSession();
  const [added, set] = useState<Reply[]>([]),
    [text, write] = useState(""),
    [busy, wait] = useState(false),
    [error, report] = useState("");
  const messages = [...replies, ...added];
  return (
    <details style={{ marginTop: 12, overflowWrap: "anywhere" }}>
      <summary style={{ cursor: "pointer" }}>
        Replies ({messages.length})
      </summary>
      {messages.map((r, i) => (
        <p key={i} style={{ marginBlock: 12 }}>
          <strong>{r.author || r.user?.name}</strong> {r.content}
        </p>
      ))}
      {data ? (
        <form
          style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            report("");
            try {
              const r = await fetch(
                course ? "/api/courses/qa" : "/api/community",
                {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    _id: id,
                    action: "reply",
                    content: text,
                  }),
                },
              );
              if (!r.ok) throw Error();
              set([
                ...added,
                { author: data.user?.name || "You", content: text },
              ]);
              write("");
            } catch {
              report("Could not post reply. Please retry.");
            } finally {
              wait(false);
            }
          }}
        >
          <input
            style={{
              minWidth: 0,
              flex: "1 1 160px",
              padding: 10,
              borderRadius: 8,
              color: "var(--text-dark)",
              background: "var(--surface-soft)",
            }}
            aria-label="Reply"
            required
            maxLength={2000}
            value={text}
            onChange={(e) => write(e.target.value)}
            placeholder="Write a reply"
          />
          <button disabled={busy || !text.trim()} className="btn btn-primary">
            Reply
          </button>
        </form>
      ) : (
        <Link href="/login">Sign in to reply</Link>
      )}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
