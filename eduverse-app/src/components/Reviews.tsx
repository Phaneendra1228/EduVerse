"use client";
import { readApi } from "@/lib/readApi";
import { useEffect, useState } from "react";
type Review = {
  _id: string;
  rating: number;
  name: string;
  message: string;
  updatedAt: string;
};
export default function Reviews({
  id,
  enrolled,
  update,
}: {
  id: string;
  enrolled: boolean;
  update: (rating: number, count: number) => void;
}) {
  const [reviews, set] = useState<Review[]>([]),
    [status, report] = useState("Loading reviews…"),
    [busy, wait] = useState(false);
  async function load() {
    const r = await readApi("/api/courses/reviews?id=" + id);
    if (!r.ok) throw Error();
    const rows: Review[] = await r.json();
    set(rows);
    update(
      rows.length
        ? Number(
            (rows.reduce((n, row) => n + row.rating, 0) / rows.length).toFixed(
              1,
            ),
          )
        : 0,
      rows.length,
    );
    report(rows.length ? "" : "No reviews yet.");
  }
  useEffect(() => {
    load().catch(() => report("Unable to load reviews."));
  }, [id]);
  return (
    <div>
      {enrolled ? (
        <form
          style={{ display: "grid", gap: 12 }}
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            const form = e.currentTarget,
              fields = new FormData(form);
            try {
              const r = await fetch("/api/courses/reviews", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  courseId: id,
                  rating: Number(fields.get("rating")),
                  message: fields.get("message"),
                }),
              });
              if (!r.ok) throw Error();
              form.reset();
              await load();
              report("Review saved.");
            } catch {
              report("Could not confirm your review. Please reload.");
            } finally {
              wait(false);
            }
          }}
        >
          <label>
            Rating{" "}
            <select name="rating">
              {[5, 4, 3, 2, 1].map((n) => (
                <option value={n} key={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </label>
          <textarea
            style={{
              padding: 12,
              color: "var(--text-dark)",
              background: "var(--surface-soft)",
            }}
            required
            maxLength={2000}
            name="message"
            aria-label="Review"
            placeholder="Share your experience"
          />
          <button className="btn btn-primary" disabled={busy}>
            Publish or update review
          </button>
        </form>
      ) : (
        <p>Enroll to review this course.</p>
      )}
      <p role="status">{status}</p>
      {reviews.map((r) => (
        <article
          key={r._id}
          style={{ marginTop: 18, overflowWrap: "anywhere" }}
        >
          <strong>
            {r.name} · {r.rating}/5
          </strong>
          <p>{r.message}</p>
          <small>{new Date(r.updatedAt).toLocaleDateString()}</small>
        </article>
      ))}
    </div>
  );
}
