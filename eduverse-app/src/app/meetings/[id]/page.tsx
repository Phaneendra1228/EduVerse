"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import Link from '@/components/IntentLink';
import { useSession } from "next-auth/react";
import { useMeetings } from "@/lib/useOverview";
import "./meeting-detail.css";
export default function MeetingDetail() {
  const { id } = useParams();
  const { status } = useSession();
  const { meetings, notice } = useMeetings();
  const meeting = meetings.find((m) => m._id === id);
  const [result, set] = useState<{
    id: string;
    registered: boolean;
    attendees: number;
  }>();
  const [message, report] = useState("");
  const [busy, wait] = useState(false);
  if (!meeting)
    return (
      <main className="container section">
        <h2>{notice || "Meeting not found or already finished."}</h2>
        <Link href="/meetings">All meetings</Link>
      </main>
    );
  const row = result?.id === meeting._id ? result : meeting;
  async function save() {
    wait(true);
    try {
      const r = await fetch("/api/meetings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, register: !row.registered }),
      });
      if (!r.ok) throw Error();
      const data = await r.json();
      set({ id, ...data });
      report(
        data.registered ? "Registration saved." : "Registration cancelled.",
      );
    } catch {
      report("Could not update registration. Refresh to check availability.");
    } finally {
      wait(false);
    }
  }
  return (
    <main>
      <header
        className="page-header"
        style={{ backgroundImage: "var(--meeting-banner-image)" }}
      >
        <div className="container">
          <h1>{meeting.title}</h1>
          <p>{meeting.category || "Sessions"} · Online</p>
        </div>
      </header>
      <section className="container section">
        <Link href="/meetings">← All meetings</Link>
        <h2>{new Date(meeting.date).toLocaleString()}</h2>
        <p>
          {row.attendees} registered ·{" "}
          {Intl.DateTimeFormat().resolvedOptions().timeZone}
        </p>
        <div
          style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 24 }}
        >
          {status === "authenticated" ? (
            <button className="btn btn-primary" disabled={busy} onClick={save}>
              {row.registered ? "Cancel RSVP" : "Register"}
            </button>
          ) : (
            <Link href="/login" className="btn btn-primary">
              Sign in to register
            </Link>
          )}
          {meeting.link.startsWith("https://") && (
            <a
              className="btn btn-secondary"
              target="_blank"
              rel="noopener noreferrer"
              href={meeting.link}
            >
              Join meeting
            </a>
          )}
        </div>
        <p role="status">{message}</p>
      </section>
    </main>
  );
}
