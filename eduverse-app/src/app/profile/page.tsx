"use client";
import { readApi } from "@/lib/readApi";

import { useLearning } from "@/lib/useLearning";
import Link from '@/components/IntentLink';
import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import "./profile.css";

export default function ProfilePage() {
  const { data: session, status, update } = useSession();
  const { data, failed } = useLearning("profile");
  const badges = [
    ["First enrollment", !!data?.courses.length],
    ["Studio starter", !!data?.tasks.length],
    [
      "Course graduate",
      !!data?.courses.some((c) => data.progress[c._id] === 100),
    ],
    ["Seven-day streak", (data?.streak || 0) >= 7],
  ] as const;
  const router = useRouter();

  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    if (values.password !== values.confirm)
      return alert("Passwords do not match.");
    try {
      const response = await fetch("/api/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) return alert((await response.json()).error);
      form.reset();
      alert("Password updated.");
    } catch {
      alert("Unable to update password. Please retry.");
    }
  }
  const [activeTab, setActiveTab] = useState("profile");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    bio: "",
    role: "student",
  });

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (status === "authenticated") {
      readApi("/api/users/profile")
        .then((res) => res.json())
        .then((data) => {
          if (data.user) {
            setFormData({
              name: data.user.name || "",
              email: data.user.email || "",
              phone: data.user.phone || "",
              bio: data.user.bio || "",
              role: data.user.role || "student",
            });
          }
          setLoading(false);
        })
        .catch((err) => {
          console.error(err);
          setLoading(false);
        });
    }
  }, [status, router]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const res = await fetch("/api/users/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          phone: formData.phone,
          bio: formData.bio,
        }),
      });

      if (res.ok) {
        await update();
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
      } else alert("Could not save profile. Check your details and try again.");
    } catch (error) {
      alert("Could not save profile. Check your connection.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || status === "loading") {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <h2>Loading Profile...</h2>
      </div>
    );
  }

  const initials = formData.name
    ? formData.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .substring(0, 2)
        .toUpperCase()
    : "U";

  return (
    <div className="profile-page-wrapper">
      <div className="profile-container">
        {/* Left Sidebar */}
        <div className="profile-sidebar">
          <div className="profile-avatar-wrapper">
            <div className="profile-avatar">
              {initials}
              <div className="profile-avatar-edit">
                <i className="fas fa-camera"></i>
              </div>
            </div>
            <h3 className="profile-name">{formData.name}</h3>
            <p className="profile-role">
              {formData.role.charAt(0).toUpperCase() + formData.role.slice(1)}{" "}
              Account
            </p>
          </div>

          <nav className="profile-nav">
            <button
              className={`profile-nav-item ${activeTab === "profile" ? "active" : ""}`}
              onClick={() => setActiveTab("profile")}
            >
              <i className="far fa-user"></i> Personal Details
            </button>
            <button
              className={`profile-nav-item ${activeTab === "security" ? "active" : ""}`}
              onClick={() => setActiveTab("security")}
            >
              <i className="fas fa-shield-alt"></i> Security & Password
            </button>
            <button
              className={`profile-nav-item ${activeTab === "achievements" ? "active" : ""}`}
              onClick={() => setActiveTab("achievements")}
            >
              <i className="fas fa-trophy"></i> Trophy Room
            </button>
            <button
              className={`profile-nav-item ${activeTab === "notifications" ? "active" : ""}`}
              onClick={() => setActiveTab("notifications")}
            >
              <i className="far fa-bell"></i> Notifications
            </button>
          </nav>
        </div>

        {/* Main Content Area */}
        <div className="profile-content">
          {activeTab === "profile" && (
            <form onSubmit={handleSave}>
              <h2>Personal Details</h2>
              <p className="subtitle">
                Update your photo and personal details here.
              </p>

              <div className="form-row">
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    name="name"
                    className="form-input"
                    value={formData.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    name="email"
                    className="form-input"
                    value={formData.email}
                    disabled
                    title="Email cannot be changed"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  className="form-input"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+1 (555) 000-0000"
                />
              </div>

              <div className="form-group">
                <label>Bio</label>
                <textarea
                  name="bio"
                  className="form-input form-textarea"
                  value={formData.bio}
                  onChange={handleChange}
                  placeholder="Tell us a little bit about yourself..."
                ></textarea>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: "32px",
                }}
              >
                <button type="submit" className="btn-save" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}{" "}
                  <i className="fas fa-check"></i>
                </button>
              </div>
            </form>
          )}

          {activeTab === "security" && (
            <form onSubmit={changePassword}>
              <h2>Security Settings</h2>
              <p className="subtitle">
                Manage your password and security preferences.
              </p>

              <div className="form-group" style={{ marginTop: "32px" }}>
                <label>Current Password</label>
                <input
                  type="password"
                  required
                  name="current"
                  placeholder="••••••••"
                  className="form-input"
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>New Password</label>
                  <input
                    type="password"
                    required
                    name="password"
                    placeholder="••••••••"
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label>Confirm New Password</label>
                  <input
                    type="password"
                    required
                    name="confirm"
                    placeholder="••••••••"
                    className="form-input"
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: "32px",
                }}
              >
                <button type="submit" className="btn-save">
                  Update Password
                </button>
              </div>
            </form>
          )}

          {activeTab === "achievements" && (
            <div className="achievements-section fade-in">
              <h2>Trophy Room</h2>
              {!data ? (
                <p>
                  {failed ? "Trophies unavailable." : "Loading achievements…"}
                </p>
              ) : (
                <>
                  <p>
                    {badges.filter((b) => b[1]).length} of {badges.length}{" "}
                    badges earned
                  </p>
                  <div
                    style={{
                      display: "grid",
                      gap: 16,
                      gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))",
                    }}
                  >
                    {badges.map(([label, earned]) => (
                      <div
                        key={label}
                        style={{
                          background: "var(--surface-soft)",
                          borderRadius: 16,
                          padding: 24,
                        }}
                      >
                        <i
                          className={earned ? "fas fa-trophy" : "fas fa-lock"}
                          style={{
                            color: earned
                              ? "var(--primary)"
                              : "var(--text-body)",
                          }}
                        />
                        <h3>{label}</h3>
                        <p>{earned ? "Earned" : "Locked"}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          {activeTab === "notifications" && (
            <div>
              <h2>Notifications</h2>
              <p>
                Manage announcement alerts in{" "}
                <Link href="/settings">Settings</Link>. Upcoming meetings appear
                on your dashboard. Email reminders are unavailable.
              </p>
              <Link href="/dashboard#notifications">
                Open dashboard notifications
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Success Toast */}
      {showToast && (
        <div
          style={{
            position: "fixed",
            bottom: "40px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "#1a1a2e",
            color: "white",
            padding: "16px 24px",
            borderRadius: "12px",
            boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            gap: "16px",
            zIndex: 9999,
            animation:
              "modalPopIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
          }}
        >
          <div
            style={{
              background: "#00b894",
              borderRadius: "50%",
              width: "32px",
              height: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <i
              className="fas fa-check"
              style={{ fontSize: "14px", color: "white" }}
            ></i>
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 600 }}>
              Profile Updated!
            </h4>
            <p
              style={{
                margin: "4px 0 0",
                fontSize: "0.85rem",
                color: "var(--text-body)",
              }}
            >
              Your personal details have been saved.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
