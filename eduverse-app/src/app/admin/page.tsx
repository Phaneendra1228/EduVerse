"use client";
import { readApi } from "@/lib/readApi";

import Support from "@/components/Support";
import React, { useState } from "react";
import Link from "next/link";

export default function AdminDashboard() {
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [meetingData, setMeetingData] = useState({
    category: "Sessions",
    title: "",
    date: "",
    link: "",
  });
  const [announcementData, setAnnouncementData] = useState({
    title: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);

  const [data, setData] = useState<any>(null);
  const [error, setError] = useState(false);
  const latest = React.useRef(0);
  const refresh = async () => {
    const request = ++latest.current;
    setError(false);
    try {
      const res = await readApi("/api/admin/analytics?view=overview", { cache: "no-store" });
      if (!res.ok) throw Error();
      const next = await res.json();
      if (request === latest.current) setData(next);
    } catch {
      if (request === latest.current) setError(true);
    }
  };
  React.useEffect(() => {
    void refresh();
  }, []);
  const handleMeetingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const date = new Date(meetingData.date);
    if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
      alert("Choose a valid future date and time.");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/meetings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...meetingData,
        date: date.toISOString(),
      }),
    }).catch(() => null);
    setLoading(false);
    if (res?.ok) {
      void refresh();
      setShowMeetingModal(false);
      setMeetingData({ category: "Sessions", title: "", date: "", link: "" });
      alert("Meeting scheduled successfully!");
    } else alert("Use a future date, title and valid HTTPS meeting link.");
  };

  const handleAnnouncementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(announcementData),
    }).catch(() => null);
    setLoading(false);
    if (res?.ok) {
      void refresh();
      setShowAnnouncementModal(false);
      setAnnouncementData({ title: "", message: "" });
      alert("Announcement sent successfully!");
    } else alert("Failed to send announcement.");
  };

  return (
    <div className="admin-overview-wrapper">
      <div className="admin-overview-header">
        <h1>Dashboard Overview</h1>
        <button className="btn btn-primary" onClick={refresh}>
          Refresh
        </button>
        {error ? (
          <p role="alert">Unable to refresh dashboard. Please retry.</p>
        ) : (
          !data && <p>Loading dashboard…</p>
        )}
      </div>

      <div className="admin-stats-grid">
        {[
          {
            title: "Total Students",
            value: data?.kpis.totalStudents ?? "—",
            icon: "fa-users",
            color: "blue",
          },
          {
            title: "Active Courses",
            value: data?.kpis.totalCourses ?? "—",
            icon: "fa-book",
            color: "teal",
          },
          {
            title: "Upcoming Meetings",
            value: data?.kpis.upcoming ?? "—",
            icon: "fa-calendar",
            color: "orange",
          },
          {
            title: "Revenue (MTD)",
            value: data
              ? "₹" + data.monthlyRevenue.at(-1).revenue.toLocaleString("en-IN")
              : "—",
            icon: "fa-indian-rupee-sign",
            color: "purple",
          },
        ].map((stat, i) => (
          <div key={i} className="admin-stat-card">
            <div className="admin-stat-info">
              <p>{stat.title}</p>
              <h3>{stat.value}</h3>
            </div>
            <div className={`admin-stat-icon ${stat.color}`}>
              <i className={`fas ${stat.icon}`}></i>
            </div>
          </div>
        ))}
      </div>

      <div className="admin-bottom-grid">
        <div className="admin-panel">
          <h3>Recent Enrollments</h3>
          <div className="admin-list">
            {data && !data.recent.length && <p>No dated enrollments yet.</p>}
            {data?.recent.map((row: any) => (
              <div key={row._id} className="admin-list-item">
                <div className="admin-list-info">
                  <h4>{row.name || "Deleted account"}</h4>
                  <p>{row.title || "Removed course"}</p>
                </div>
                <div className="admin-list-right">
                  ₹{row.amountPaise / 100}
                  <p>{new Date(row.createdAt).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="admin-panel">
          <h3>Quick Actions</h3>
          <div className="admin-actions">
            <Link
              href="/admin/courses/new"
              className="admin-action-btn"
              style={{ textDecoration: "none" }}
            >
              <span>
                <i
                  className="fas fa-plus"
                  style={{ color: "#818cf8", marginRight: "8px" }}
                ></i>{" "}
                Add New Course
              </span>
              <i className="fas fa-chevron-right"></i>
            </Link>
            <button
              onClick={() => setShowMeetingModal(true)}
              className="admin-action-btn"
            >
              <span>
                <i
                  className="fas fa-calendar-plus"
                  style={{ color: "#2dd4bf", marginRight: "8px" }}
                ></i>{" "}
                Schedule Meeting
              </span>
              <i className="fas fa-chevron-right"></i>
            </button>
            <button
              onClick={() => setShowAnnouncementModal(true)}
              className="admin-action-btn"
            >
              <span>
                <i
                  className="fas fa-bullhorn"
                  style={{ color: "#fb7185", marginRight: "8px" }}
                ></i>{" "}
                Send Announcement
              </span>
              <i className="fas fa-chevron-right"></i>
            </button>
            <Link
              href="/admin/analytics"
              className="admin-action-btn"
              style={{ textDecoration: "none" }}
            >
              <span>
                <i
                  className="fas fa-chart-line"
                  style={{ color: "#f59e0b", marginRight: "8px" }}
                ></i>{" "}
                Revenue Analytics
              </span>
              <i className="fas fa-chevron-right"></i>
            </Link>
          </div>
        </div>
      </div>

      {data && (
        <div className="admin-bottom-grid">
          <section className="admin-panel">
            <h3>Upcoming meetings</h3>
            {!data.meetings.length && <p>No meetings scheduled.</p>}
            {data.meetings.map((m: any) => (
              <div className="admin-list-item" key={m._id}>
                <a href={m.link} target="_blank" rel="noopener noreferrer">
                  {m.title}
                </a>
                <time>{new Date(m.date).toLocaleString()}</time>
              </div>
            ))}
          </section>
          <section className="admin-panel">
            <h3>Latest announcements</h3>
            {!data.news.length && <p>No announcements yet.</p>}
            {data.news.map((n: any) => (
              <article key={n._id}>
                <strong>{n.title}</strong>
                <p>{n.message}</p>
                <small>{new Date(n.date).toLocaleString()}</small>
              </article>
            ))}
          </section>
        </div>
      )}
      <Support admin/>{showMeetingModal && (
        <div className="admin-modal-overlay">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h2>Schedule Meeting</h2>
              <button
                aria-label="Close dialog"
                className="admin-modal-close"
                onClick={() => setShowMeetingModal(false)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <form
              onSubmit={handleMeetingSubmit}
              style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "0.5rem",
                    fontWeight: "bold",
                  }}
                >
                  Meeting category
                </label>
                <select
                  aria-label="Meeting category"
                  className="admin-input"
                  value={meetingData.category}
                  onChange={(e) =>
                    setMeetingData({ ...meetingData, category: e.target.value })
                  }
                >
                  {[
                    "Sessions",
                    "Workshops",
                    "Seminars",
                    "Conferences",
                    "Webinars",
                    "Programs",
                  ].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <label>Meeting Topic *</label>
                <input
                  required
                  type="text"
                  className="admin-input"
                  value={meetingData.title}
                  onChange={(e) =>
                    setMeetingData({ ...meetingData, title: e.target.value })
                  }
                  placeholder="e.g. Weekly Mentorship Call"
                />
              </div>
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "0.5rem",
                    fontWeight: "bold",
                  }}
                >
                  Date & Time *
                </label>
                <input
                  required
                  type="datetime-local"
                  className="admin-input"
                  value={meetingData.date}
                  onChange={(e) =>
                    setMeetingData({ ...meetingData, date: e.target.value })
                  }
                />
              </div>
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "0.5rem",
                    fontWeight: "bold",
                  }}
                >
                  Meeting Link (Zoom/Meet) *
                </label>
                <input
                  required
                  type="url"
                  className="admin-input"
                  value={meetingData.link}
                  onChange={(e) =>
                    setMeetingData({ ...meetingData, link: e.target.value })
                  }
                  placeholder="https://..."
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                style={{
                  marginTop: "1rem",
                  padding: "0.75rem",
                  borderRadius: "0.5rem",
                  background: "#2dd4bf",
                  color: "#111126",
                  fontWeight: "bold",
                  border: "none",
                  cursor: loading ? "not-allowed" : "pointer",
                }}
              >
                {loading ? "Scheduling..." : "Schedule Now"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Announcement Modal */}
      {showAnnouncementModal && (
        <div className="admin-modal-overlay">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h2>Send Announcement</h2>
              <button
                aria-label="Close dialog"
                className="admin-modal-close"
                onClick={() => setShowAnnouncementModal(false)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <form
              onSubmit={handleAnnouncementSubmit}
              style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "0.5rem",
                    fontWeight: "bold",
                  }}
                >
                  Announcement Title *
                </label>
                <input
                  required
                  type="text"
                  className="admin-input"
                  value={announcementData.title}
                  onChange={(e) =>
                    setAnnouncementData({
                      ...announcementData,
                      title: e.target.value,
                    })
                  }
                  placeholder="e.g. New Course Dropped!"
                />
              </div>
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "0.5rem",
                    fontWeight: "bold",
                  }}
                >
                  Message Body *
                </label>
                <textarea
                  required
                  className="admin-input"
                  rows={4}
                  value={announcementData.message}
                  onChange={(e) =>
                    setAnnouncementData({
                      ...announcementData,
                      message: e.target.value,
                    })
                  }
                  placeholder="Write your announcement here..."
                ></textarea>
              </div>
              <button
                type="submit"
                disabled={loading}
                style={{
                  marginTop: "1rem",
                  padding: "0.75rem",
                  borderRadius: "0.5rem",
                  background: "#fb7185",
                  color: "#111126",
                  fontWeight: "bold",
                  border: "none",
                  cursor: loading ? "not-allowed" : "pointer",
                }}
              >
                {loading ? "Sending..." : "Send Announcement"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
