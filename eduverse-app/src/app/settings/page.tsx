"use client";
import { readApi } from "@/lib/readApi";

import React, { useState } from "react";
import { useTheme } from "@/components/Theme";
import Link from '@/components/IntentLink';

export default function SettingsPage() {
  const [notifications, setNotifications] = useState(true);
  const [emailUpdates, setEmailUpdates] = useState(false);
  const [darkMode, setDarkMode] = useTheme();
  const [ready, enable] = useState(false);
  const [message, report] = useState("");
  React.useEffect(() => {
    readApi("/api/users/notifications?view=settings")
      .then(async (r) => {
        if (!r.ok) throw Error();
        const d = await r.json();
        setNotifications(d.alerts);
        setEmailUpdates(d.emailUpdates);
        enable(true);
      })
      .catch(() => report("Sign in or reload to change alerts."));
  }, []);
  async function save(alerts: boolean, emailUpdates: boolean) {
    enable(false);
    report("Saving…");
    try {
      const r = await fetch("/api/users/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alerts, emailUpdates }),
      });
      if (!r.ok) throw Error();
      setNotifications(alerts);
      setEmailUpdates(emailUpdates);
      report("Preferences saved.");
      window.dispatchEvent(new Event("edu-read"));
    } catch {
      report("Unable to save. Please retry.");
    } finally {
      enable(true);
    }
  }

  return (
    <div className="page active" id="page-settings">
      <div
        className="page-header"
        style={{ backgroundImage: "var(--hero-banner-image)" }}
      >
        <div className="container">
          <Link
            href="/dashboard"
            style={{
              color: "white",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "16px",
              opacity: 0.8,
            }}
          >
            <i className="fas fa-arrow-left"></i> Back to Dashboard
          </Link>
          <h1>Account Settings</h1>
          <p>Manage your preferences and application settings.</p>
        </div>
      </div>
      <section className="section section-light">
        <div
          className="container"
          style={{ maxWidth: "800px", margin: "0 auto" }}
        >
          <div
            className="profile-card"
            style={{ marginBottom: "24px", textAlign: "left", padding: "32px" }}
          >
            <h3
              style={{
                borderBottom: "1px solid #eee",
                paddingBottom: "16px",
                marginBottom: "24px",
              }}
            >
              General Preferences
            </h3>
            <p role="status">{message}</p>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <div>
                <h4 style={{ margin: "0 0 4px", color: "var(--text-dark)" }}>
                  In-app notifications
                </h4>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.85rem",
                    color: "var(--text-body)",
                  }}
                >
                  Show the notification bell while signed in.
                </p>
              </div>
              <label
                style={{
                  position: "relative",
                  display: "inline-block",
                  width: "48px",
                  height: "26px",
                }}
              >
                <input
                  type="checkbox"
                  aria-label="Notifications"
                  checked={notifications}
                  disabled={!ready}
                  onChange={() => save(!notifications, emailUpdates)}
                  style={{
                    opacity: 0,
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    cursor: "pointer",
                    zIndex: 1,
                  }}
                />
                <span
                  style={{
                    position: "absolute",
                    cursor: "pointer",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: notifications ? "#6c5ce7" : "#ccc",
                    transition: ".4s",
                    borderRadius: "34px",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      content: '""',
                      height: "18px",
                      width: "18px",
                      left: notifications ? "26px" : "4px",
                      bottom: "4px",
                      backgroundColor: "var(--panel, white)",
                      transition: ".4s",
                      borderRadius: "50%",
                    }}
                  ></span>
                </span>
              </label>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <div>
                <h4 style={{ margin: "0 0 4px", color: "var(--text-dark)" }}>
                  Email Updates
                </h4>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.85rem",
                    color: "var(--text-body)",
                  }}
                >
                  Saved preference only. Newsletter delivery is unavailable.
                </p>
              </div>
              <label
                style={{
                  position: "relative",
                  display: "inline-block",
                  width: "48px",
                  height: "26px",
                }}
              >
                <input
                  type="checkbox"
                  aria-label="Email updates"
                  checked={emailUpdates}
                  disabled={!ready}
                  onChange={() => save(notifications, !emailUpdates)}
                  style={{
                    opacity: 0,
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    cursor: "pointer",
                    zIndex: 1,
                  }}
                />
                <span
                  style={{
                    position: "absolute",
                    cursor: "pointer",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: emailUpdates ? "#6c5ce7" : "#ccc",
                    transition: ".4s",
                    borderRadius: "34px",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      content: '""',
                      height: "18px",
                      width: "18px",
                      left: emailUpdates ? "26px" : "4px",
                      bottom: "4px",
                      backgroundColor: "var(--panel, white)",
                      transition: ".4s",
                      borderRadius: "50%",
                    }}
                  ></span>
                </span>
              </label>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h4 style={{ margin: "0 0 4px", color: "var(--text-dark)" }}>
                  Dark Mode Theme
                </h4>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.85rem",
                    color: "var(--text-body)",
                  }}
                >
                  Toggle dark mode interface.
                </p>
              </div>
              <label
                style={{
                  position: "relative",
                  display: "inline-block",
                  width: "48px",
                  height: "26px",
                }}
              >
                <input
                  type="checkbox"
                  aria-label="Dark mode preference"
                  checked={darkMode}
                  onChange={() => setDarkMode(!darkMode)}
                  style={{
                    opacity: 0,
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    cursor: "pointer",
                    zIndex: 1,
                  }}
                />
                <span
                  style={{
                    position: "absolute",
                    cursor: "pointer",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: darkMode ? "#6c5ce7" : "#ccc",
                    transition: ".4s",
                    borderRadius: "34px",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      content: '""',
                      height: "18px",
                      width: "18px",
                      left: darkMode ? "26px" : "4px",
                      bottom: "4px",
                      backgroundColor: "var(--panel, white)",
                      transition: ".4s",
                      borderRadius: "50%",
                    }}
                  ></span>
                </span>
              </label>
            </div>
          </div>

          <div
            className="profile-card"
            style={{ textAlign: "left", padding: "32px" }}
          >
            <h3
              style={{
                borderBottom: "1px solid #eee",
                paddingBottom: "16px",
                marginBottom: "24px",
                color: "#e74c3c",
              }}
            >
              Danger Zone
            </h3>
            <p
              style={{
                fontSize: "0.9rem",
                color: "var(--text-body)",
                marginBottom: "16px",
              }}
            >
              Once you delete your account, there is no going back. Please be
              certain.
            </p>
            <button
              disabled
              title="Account deletion is unavailable"
              style={{
                background: "rgba(231,76,60,0.1)",
                color: "#e74c3c",
                border: "1px solid rgba(231,76,60,0.2)",
                padding: "10px 20px",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: "bold",
              }}
            >
              Account deletion unavailable
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
