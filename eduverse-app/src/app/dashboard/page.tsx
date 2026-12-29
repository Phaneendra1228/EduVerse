"use client";
import Link from "next/link";
import { useLearning } from "@/lib/useLearning";
import { useEffect } from "react";

export default function DashboardPage() {
  const { data, failed, reload, status } = useLearning();
  useEffect(() => {
    if (data && location.hash === "#enrolled-courses")
      document.getElementById("enrolled-courses")?.scrollIntoView();
  }, [!!data]);
  if (status === "unauthenticated")
    return <Link href="/login">Sign in to open your dashboard</Link>;
  if (!data)
    return failed ? (
      <div className="panel" role="alert">
        Could not load your learning records.{" "}
        <button className="btn btn-primary" onClick={reload}>
          Try again
        </button>
      </div>
    ) : (
      <p role="status">Loading your dashboard…</p>
    );
  const {
    courses: enrolledCourses,
    progress: courseProgress,
    meetings,
    events,
    streak,
    week,
  } = data;
  const completed = enrolledCourses.filter(
    (c) => courseProgress[c._id] === 100,
  );
  const minutes = week.reduce((n, d) => n + d.seconds, 0) / 60;
  const max = Math.max(60, ...week.map((d) => d.seconds));
  return (
    <>
      {failed && (
        <p role="alert">
          Showing the last saved data. <button onClick={reload}>Retry</button>
        </p>
      )}
      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-book-open"></i>
          </div>
          <h3>{enrolledCourses.length}</h3>
          <p>Enrolled Courses</p>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-clock"></i>
          </div>
          <h3>
            {Number(
              enrolledCourses
                .reduce((sum, c) => sum + (c.hours || 0), 0)
                .toFixed(2),
            )}
            h
          </h3>
          <p>Enrolled Hours</p>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-trophy"></i>
          </div>
          <h3>{completed.length}</h3>
          <p>Certificates Earned</p>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-fire"></i>
          </div>
          <h3>{streak}</h3>
          <p>Day Streak</p>
        </div>
      </div>

      {/* Grid: Progress + Schedule */}
      <div className="dashboard-grid">
        <div
          className="panel"
          id="enrolled-courses"
          style={{ scrollMarginTop: "100px" }}
        >
          <div className="panel-header">
            <h3>Course Progress</h3>
            <Link href="/courses">Explore Courses</Link>
          </div>

          {enrolledCourses.length === 0 ? (
            <div
              style={{
                padding: "30px 20px",
                textAlign: "center",
                background: "var(--surface-soft, #fafaff)",
                borderRadius: "12px",
                border: "1px dashed #d0d0e0",
              }}
            >
              <p style={{ color: "var(--text-body)", marginBottom: "16px" }}>
                You haven't enrolled in any courses yet.
              </p>
              <Link
                href="/courses"
                style={{
                  display: "inline-block",
                  padding: "10px 24px",
                  background: "var(--primary)",
                  color: "#fff",
                  borderRadius: "8px",
                  fontWeight: 600,
                }}
              >
                Browse Courses
              </Link>
            </div>
          ) : (
            enrolledCourses.map((course, index) => {
              // Get actual live progress from database
              const progress = courseProgress[course._id] || 0;
              const colors = [
                "var(--primary)",
                "var(--accent)",
                "var(--gold-dark)",
                "#ff6b6b",
              ];
              const bgs = [
                "rgba(108,92,231,0.1)",
                "rgba(0,206,201,0.1)",
                "rgba(249,202,36,0.1)",
                "rgba(255,107,107,0.1)",
              ];
              const iconColor = colors[index % colors.length];
              const iconBg = bgs[index % bgs.length];

              return (
                <article key={course._id}>
                  <Link
                    href={`/courses/${course._id}`}
                    style={{ display: "block", textDecoration: "none" }}
                  >
                    <div className="progress-card">
                      <div
                        className="progress-card-icon"
                        style={{ background: iconBg, color: iconColor }}
                      >
                        <i className="fas fa-laptop-code"></i>
                      </div>
                      <div className="progress-card-info">
                        <h4 style={{ color: "var(--text-dark)" }}>
                          {course.title}
                        </h4>
                        <p>{course.tag}</p>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{ width: `${progress}%` }}
                          ></div>
                        </div>
                      </div>
                      <div className="progress-card-percent">
                        {progress === 100 ? (
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "flex-end",
                              gap: "4px",
                            }}
                          >
                            <span>100%</span>
                            <span
                              style={{
                                fontSize: "0.75rem",
                                color: "var(--gold-dark)",
                                fontWeight: 700,
                              }}
                            >
                              <i className="fas fa-award"></i> Certificate
                            </span>
                          </div>
                        ) : (
                          `${progress}%`
                        )}
                      </div>
                    </div>
                  </Link>
                  <Link
                    className="study-link"
                    href={
                      progress === 100
                        ? "/certificate/" + course._id
                        : "/test/" + course._id
                    }
                  >
                    {progress === 100
                      ? "View certificate"
                      : progress
                        ? "Retake assessment"
                        : "Start assessment"}{" "}
                    →
                  </Link>
                </article>
              );
            })
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3>Upcoming meetings</h3>
            <Link href="/meetings">All meetings</Link>
          </div>
          {!meetings.length && <p>No upcoming meetings.</p>}
          {meetings.map((m) => (
            <a
              className="schedule-item"
              key={m._id}
              href={m.link}
              target="_blank"
              rel="noopener noreferrer"
            >
              <div className="schedule-info">
                <h4>{m.title}</h4>
                <p>{new Date(m.date).toLocaleString()}</p>
              </div>
              <span>Join ↗</span>
            </a>
          ))}
        </div>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <h3>Study time · Last 7 days</h3>
            <Link href="/#planner">Planner</Link>
          </div>
          <strong>
            {Math.floor(minutes / 60)}h {minutes % 60}m
          </strong>
          <div className="chart-area" id="weeklyChart">
            {week.map((d) => (
              <div
                className="chart-bar"
                key={d.day}
                title={d.day + " · " + d.seconds / 60 + " min"}
                data-label={new Date(d.day + "T12:00:00").toLocaleDateString(
                  undefined,
                  { weekday: "short" },
                )}
                style={{ height: (d.seconds / max) * 100 + "%" }}
              >
                <small>{d.seconds / 60}m</small>
              </div>
            ))}
          </div>
          <p>
            Estimated active time in enrolled courses, assessments and Study
            Studio. Pauses after two minutes of inactivity.
          </p>
        </section>
        <section className="panel">
          <div className="panel-header">
            <h3>Recent activity</h3>
            <Link href="/studio">Study Studio</Link>
          </div>
          {!events.length && <p>Your study activity will appear here.</p>}
          {events.map((e, i) => (
            <div className="activity-item" key={i}>
              <div className="activity-info">
                <h4>{e.label}</h4>
                <p>{new Date(e.date).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </section>
      </div>
      {/* Certificates */}
      <div className="panel" style={{ marginBottom: "32px" }}>
        <div className="panel-header">
          <h3>Certificates</h3>
          <Link href="/certificates">View All</Link>
        </div>
        {completed.map((c) => (
          <Link
            key={c._id}
            className="cert-card"
            href={"/certificate/" + c._id}
          >
            {c.title} · View certificate
          </Link>
        ))}
        {!completed.length && (
          <p>Pass a course assessment to earn a certificate.</p>
        )}
      </div>
    </>
  );
}
