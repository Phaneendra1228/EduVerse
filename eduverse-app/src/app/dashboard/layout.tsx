"use client";
import React, { useEffect, useState } from "react";
import { useTheme } from "@/components/Theme";
import { useSession } from "next-auth/react";
import { useAnnouncements } from "@/lib/useAnnouncements";
import Link from '@/components/IntentLink';
import { usePathname } from "next/navigation";
import "./dashboard.css";
import { useSidebar } from "@/lib/useSidebar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data } = useSession();
  const userName = data?.user?.name || "Student";
  const [dark, change] = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = useSidebar("sidebar");
  const [showNotifications, setShowNotifications] = useState(false);
  const { alerts, notifications, unreadCount, markAllAsRead, failed } =
    useAnnouncements();
  useEffect(() => {
    function followHash() {
      setShowNotifications(location.hash === "#notifications");
    }
    function close(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowNotifications(false);
      }
    }
    followHash();
    window.addEventListener("hashchange", followHash);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("hashchange", followHash);
      window.removeEventListener("keydown", close);
    };
  }, []);
  const pathname = usePathname();

  const handleLogout = async () => {
    const { signOut } = await import("next-auth/react");
    await signOut({ callbackUrl: "/login" });
  };

  return (
    <div className="dashboard-body">
      {isSidebarOpen && (
        <button
          aria-label="Close sidebar"
          className="dashboard-scrim"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      <aside className={`sidebar ${isSidebarOpen ? "open" : ""}`} id="sidebar">
        <Link href="/" className="sidebar-logo">
          Edu<span>Verse</span>
        </Link>
        <nav className="sidebar-nav" onClick={() => setIsSidebarOpen(false)}>
          <div className="nav-section">Main</div>
          <Link
            href="/dashboard"
            className={pathname === "/dashboard" ? "active" : ""}
          >
            <i className="fas fa-th-large"></i> Dashboard
          </Link>
          <Link href="/dashboard#enrolled-courses">
            <i className="fas fa-book-open"></i> My Courses
          </Link>
          <Link href="/meetings">
            <i className="fas fa-calendar-alt"></i> Meetings
          </Link>
          <Link href="/career">
            <i className="fas fa-route"></i> Career Path
          </Link>
          <div className="nav-section">Tools</div>
          <Link href="/studio">Study Studio</Link>
          <Link href="/resume">
            <i className="fas fa-file-alt"></i> Resume Builder
          </Link>
          <Link href="/dossier">
            <i className="fas fa-chart-bar"></i> Dossier
          </Link>
          <Link href="/certificates">
            <i className="fas fa-certificate"></i> My Certificates
          </Link>
          <div className="nav-section">Account</div>
          <Link href="/profile">
            <i className="fas fa-user-circle"></i> Profile
          </Link>
          <Link href="/settings">
            <i className="fas fa-cog"></i> Settings
          </Link>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              change(!dark);
            }}
            style={{ cursor: "pointer" }}
          >
            <i className="fas fa-moon"></i>
            {dark ? " Light Mode" : " Dark Mode"}
          </a>

          <div className="nav-section">Community & Support</div>
          <Link href="/community">
            <i className="fas fa-users"></i> Community Hub
          </Link>
          <Link href="/leaderboard">
            <i className="fas fa-crown"></i> Leaderboard
          </Link>
          <Link href="/help">
            <i className="fas fa-life-ring"></i> Help Center
          </Link>
        </nav>

        <div
          className="sidebar-bottom"
          style={{
            marginTop: "auto",
            borderTop: "1px solid rgba(108,92,231,0.1)",
            background: "#fff",
          }}
        >
          <button
            className="logout-btn"
            onClick={handleLogout}
            style={{
              margin: "8px 12px",
              padding: "12px 16px",
              width: "calc(100% - 24px)",
            }}
          >
            <i className="fas fa-sign-out-alt"></i> Logout
          </button>
          <div
            className="sidebar-user"
            style={{ borderTop: "none", padding: "12px 20px 20px 20px" }}
          >
            <div className="sidebar-avatar">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="sidebar-user-info">
              <h4>{userName}</h4>
              <p>
                {data?.user && "role" in data.user
                  ? String(data.user.role)
                  : "Student"}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main">
        {/* Top Bar */}
        <div className="topbar">
          <div className="topbar-left">
            <h1>Dashboard</h1>
            <p>Welcome back! Here's your learning summary.</p>
          </div>
          <div className="topbar-right">
            <form className="topbar-search" action="/courses">
              <i className="fas fa-search"></i>
              <input
                type="search"
                name="q"
                aria-label="Search courses"
                placeholder="Search courses, topics..."
              />
            </form>
            {alerts && (
              <div style={{ position: "relative" }}>
                <button
                  className="topbar-icon"
                  aria-label="Notifications"
                  aria-expanded={showNotifications}
                  onClick={() => {
                    if (showNotifications && location.hash === "#notifications")
                      history.replaceState(null, "", location.pathname);
                    setShowNotifications(!showNotifications);
                  }}
                >
                  <i className="fas fa-bell"></i>
                  {unreadCount > 0 && <span className="badge" />}
                </button>
                {showNotifications && (
                  <div className="topbar-dropdown">
                    <div className="dropdown-header">
                      <h4>Notifications</h4>
                      <button
                        type="button"
                        disabled={!unreadCount}
                        onClick={markAllAsRead}
                        className="clear-btn"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="dropdown-list">
                      {failed && notifications.length > 0 && (
                        <p role="alert">
                          Unable to sync announcements. Please retry.
                        </p>
                      )}
                      {!notifications.length && (
                        <p style={{ padding: 16 }}>
                          {failed
                            ? "Announcements unavailable"
                            : "No announcements yet."}
                        </p>
                      )}
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={
                            "dropdown-item" + (n.isRead ? "" : " unread")
                          }
                        >
                          <div className="item-content">
                            <p>
                              <strong>{n.title}</strong> {n.message}
                            </p>
                            <span>
                              {new Date(n.timestamp).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            <Link
              className="topbar-icon"
              aria-label="Study room messages"
              href="/studio#rooms"
            >
              <i className="fas fa-envelope" />
            </Link>
            <button
              aria-label="Toggle sidebar"
              aria-controls="sidebar"
              aria-expanded={isSidebarOpen}
              className="hamburger-btn"
              onClick={() => { setShowNotifications(false); setIsSidebarOpen(!isSidebarOpen); }}
            >
              <i className="fas fa-bars"></i>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
