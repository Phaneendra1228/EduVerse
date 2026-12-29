"use client";
import { readApi } from "@/lib/readApi";
import Link from '@/components/IntentLink';
import React, { useState } from "react";

export default function MeetingsPage() {
  const [activeTab, setActiveTab] = useState("All Events");
  const [interactive, setInteractive] = useState(false);

  const [notice, report] = useState("Loading meetings…");
  const [scheduled, setScheduled] = useState<
    {
      _id: string;
      category?: string;
      title: string;
      date: string;
      link: string;
    }[]
  >([]);
  React.useEffect(() => {
    setInteractive(true);
    readApi("/api/meetings")
      .then(async (r) => {
        if (!r.ok || r.headers.get("X-Meetings-Status") === "offline")
          throw Error();
        setScheduled(await r.json());
        report("");
      })
      .catch(() => report("Meetings unavailable. Please refresh."));
  }, []);
  const tabs = [
    "All Events",
    "Workshops",
    "Seminars",
    "Conferences",
    "Webinars",
    "Sessions",
    "Programs",
  ];

  const filteredMeetings =
    activeTab === "All Events"
      ? scheduled
      : scheduled.filter((m) => (m.category || "Sessions") === activeTab);

  return (
    <div className="page active" id="page-meetings">
      <div
        className="page-header"
        style={{ backgroundImage: "var(--meeting-banner-image)" }}
      >
        <div className="container">
          <h1>Meetings & Events</h1>
          <p>
            Connect, collaborate, and grow through our curated live sessions and
            workshops.
          </p>
        </div>
      </div>
      <section className="section section-dark">
        <div className="container">
          <div className="meetings-tabs">
            {tabs.map((tab) => (
              <button
                key={tab}
                aria-pressed={activeTab === tab}
                disabled={!interactive}
                className={`meeting-tab ${activeTab === tab ? "active" : ""}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          {!filteredMeetings.length && (
            <div className="meeting-empty" role="status" key={activeTab}>
              <i aria-hidden="true" className="fa-regular fa-calendar" />
              <p>{notice || (scheduled.length ? "No upcoming meetings in this category." : "No meetings scheduled yet.")}</p>
              {!notice && (scheduled.length ? (
                <button className="meeting-tab" onClick={() => setActiveTab("All Events")}>View all events</button>
              ) : <Link href="/courses">Explore courses <span aria-hidden="true">→</span></Link>)}
            </div>
          )}
          <div className="meetings-grid" key={activeTab + "-results"}>
            {filteredMeetings.map((meeting) => (
              <article
                key={meeting._id}
                className="panel"
                style={{
                  background: "var(--panel)",
                  color: "var(--text-dark)",
                  padding: 24,
                  borderRadius: 16,
                }}
              >
                <small>{meeting.category || "Sessions"}</small>
                <h2>
                  <Link href={"/meetings/" + meeting._id}>{meeting.title}</Link>
                </h2>
                <p>{new Date(meeting.date).toLocaleString()}</p>
                <Link
                  className="btn btn-secondary"
                  href={"/meetings/" + meeting._id}
                >
                  Details & RSVP
                </Link>
                {meeting.link?.startsWith("https://") && (
                  <a
                    className="btn btn-primary"
                    href={meeting.link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Join meeting
                  </a>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
