"use client";
import { preferences } from "@/lib/preferences";

import { useState, useEffect } from "react";
import { signIn, getProviders, getSession } from "next-auth/react";

import "./login.css";

import { useOverview } from "@/lib/useOverview";
export default function Login() {
  const stats = useOverview();
  const [providers, setProviders] = useState<string[]>([]);
  useEffect(() => {
    getProviders().then((p) => setProviders(Object.keys(p || {})));
  }, []);
  const [remember, setRemember] = useState(false);
  useEffect(() => {
    const saved = preferences.getItem("edu-login-email");
    if (saved) {
      setRemember(true);
      const input = document.getElementById("email") as HTMLInputElement;
      if (input) input.value = saved;
    }
  }, []);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);


  const [token, reset] = useState("");
  const [notice, report] = useState("");
  const [sending, wait] = useState(false);
  useEffect(() => {
    const value = new URLSearchParams(location.hash.slice(1)).get("reset");
    if (value) {
      reset(value);
      setShowForgotModal(true);
      history.replaceState(null, "", location.pathname);
    }
    if (new URLSearchParams(location.search).has("error"))
      alert(
        "Sign-in failed. Check that your provider has a verified email address and try again.",
      );
  }, []);
  async function recover(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      fields = new FormData(form);
    if (token && fields.get("password") !== fields.get("confirm")) {
      report("Passwords must match.");
      return;
    }
    wait(true);
    report("");
    try {
      const r = await fetch("/api/auth/reset", {
        method: token ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          token
            ? { token, password: fields.get("password") }
            : { email: fields.get("email") },
        ),
      });
      const d = await r.json();
      report(d.message);
      if (r.ok) {
        form.reset();
        if (token) {
          reset("");
          setMode("login");
        }
      }
    } catch {
      report("Recovery unavailable. Please try again later.");
    } finally {
      wait(false);
    }
  }
  // Forgot Password State
  const [showForgotModal, setShowForgotModal] = useState(false);

  const [particles, setParticles] = useState<any[]>([]);

  useEffect(() => {
    const colors = [
      "rgba(108,92,231,0.4)",
      "rgba(0,206,201,0.35)",
      "rgba(249,202,36,0.3)",
      "rgba(162,155,254,0.3)",
      "rgba(85,239,196,0.25)",
    ];
    const newParticles = Array.from({ length: 35 }).map((_, i) => ({
      id: i,
      size: Math.random() * 6 + 2,
      duration: Math.random() * 15 + 10,
      delay: Math.random() * 20,
      left: Math.random() * 100,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    setParticles(newParticles);
  }, []);

  const handleAuth = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    if (mode === "login" || mode === "signup") {
      if (mode === "signup" && password !== formData.get("confirmPassword")) {
        alert("Passwords do not match.");
        return;
      }
      setLoading(true);
      try {
        const result = await signIn("credentials", {
          mode,
          fullName: formData.get("fullName") || "",
          email: email.trim(),
          password,
          redirect: false,
        });

        if (result?.ok) {
          if (remember) preferences.setItem("edu-login-email", email.trim());
          else preferences.removeItem("edu-login-email");
          // Hard navigation is faster than client-side routing for post-login redirect.
          const user = (await getSession())?.user;
          if (user && "role" in user && user.role === "admin") {
            window.location.href = "/admin";
          } else {
            window.location.href = "/dashboard";
          }
        } else {
          alert(
            result?.error ||
              "Authentication failed. Please check your credentials.",
          );
          setLoading(false);
        }
      } catch {
        setLoading(false);
        alert("Sign-in service unavailable. Please try again.");
      }
    }
  };

  return (
    <div className="login-page-wrapper">
      <div className="login-container">
        {/* ===== Left Panel ===== */}
        <div className="login-left">
          <div className="login-grid-pattern"></div>
          <div className="login-particles">
            {particles.map((p) => (
              <div
                key={p.id}
                className="login-particle"
                style={{
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  left: `${p.left}%`,
                  background: p.color,
                  animationDuration: `${p.duration}s`,
                  animationDelay: `-${p.delay}s`,
                  boxShadow: `0 0 ${p.size * 2}px ${p.color}`,
                }}
              />
            ))}
          </div>

          <div className="floating-shape shape-1"></div>
          <div className="floating-shape shape-2"></div>
          <div className="floating-shape shape-3"></div>

          <div className="login-left-content">
            <div className="login-brand">
              <div className="login-brand-logo">
                <i className="fas fa-graduation-cap"></i> EduVerse
              </div>
              <div className="login-brand-tagline">Learn Without Limits</div>
            </div>

            <div className="login-left-hero">
              <h2>
                Unlock Your <span>Full Potential</span> With World-Class Courses
              </h2>
              <p>
                Join thousands of learners who&apos;ve transformed their careers
                through expert-led, interactive education.
              </p>
            </div>

            <div className="login-stats">
              <div className="login-stat">
                <span className="login-stat-icon">👨‍🎓</span>
                <h4>{stats.students}</h4>
                <p>Registered Students</p>
              </div>
              <div className="login-stat">
                <span className="login-stat-icon">📚</span>
                <h4>{stats.courses}</h4>
                <p>Expert Courses</p>
              </div>
              <div className="login-stat">
                <span className="login-stat-icon">🏆</span>
                <h4>{stats.instructors}</h4>
                <p>Instructors</p>
              </div>
            </div>
          </div>
        </div>

        {/* ===== Right Panel ===== */}
        <div className="login-right">
          <div className="login-form-wrapper">
            <div className="login-form-header">
              <div className="mobile-logo">
                <i className="fas fa-graduation-cap"></i> EduVerse
              </div>
              <h1>
                {mode === "login" ? "Welcome Back 👋" : "Create Account ✨"}
              </h1>
              <p>
                {mode === "login"
                  ? "Enter your credentials to access your account"
                  : "Start your learning journey today"}
              </p>
            </div>

            <div className="auth-toggle">
              <button
                className={`auth-toggle-btn ${mode === "login" ? "active" : ""}`}
                onClick={() => setMode("login")}
                type="button"
              >
                <i className="fas fa-sign-in-alt"></i>&nbsp; Login
              </button>
              <button
                className={`auth-toggle-btn ${mode === "signup" ? "active" : ""}`}
                onClick={() => setMode("signup")}
                type="button"
              >
                <i className="fas fa-user-plus"></i>&nbsp; Sign Up
              </button>
            </div>

            <form className="login-form" onSubmit={handleAuth}>
              <div
                className={`signup-fields ${mode === "signup" ? "show" : ""}`}
              >
                <div className="input-group">
                  <label htmlFor="fullName">Full Name</label>
                  <div className="input-field-wrap">
                    <input
                      type="text"
                      id="fullName"
                      name="fullName"
                      required={mode === "signup"}
                      disabled={mode !== "signup"}
                      placeholder="Phaneendra"
                    />
                    <i className="fas fa-user field-icon"></i>
                  </div>
                </div>
              </div>

              <div className="input-group">
                <label htmlFor="email">Email Address</label>
                <div className="input-field-wrap">
                  <input
                    type="email"
                    id="email"
                    name="email"
                    placeholder="you@example.com"
                    required
                  />
                  <i className="fas fa-envelope field-icon"></i>
                </div>
              </div>

              <div className="input-group">
                <label htmlFor="password">Password</label>
                <div className="input-field-wrap">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    minLength={mode === "signup" ? 8 : undefined}
                    placeholder="••••••••"
                    required
                  />
                  <i className="fas fa-lock field-icon"></i>
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <i
                      className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"}`}
                    ></i>
                  </button>
                </div>
              </div>

              <div
                className={`signup-fields ${mode === "signup" ? "show" : ""}`}
              >
                <div className="input-group">
                  <label htmlFor="confirmPassword">Confirm Password</label>
                  <div className="input-field-wrap">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      id="confirmPassword"
                      name="confirmPassword"
                      required={mode === "signup"}
                      disabled={mode !== "signup"}
                      placeholder="••••••••"
                    />
                    <i className="fas fa-shield-halved field-icon"></i>
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                    >
                      <i
                        className={`fas ${showConfirmPassword ? "fa-eye-slash" : "fa-eye"}`}
                      ></i>
                    </button>
                  </div>
                </div>
              </div>

              {mode === "login" && (
                <div className="form-options">
                  <label className="remember-me">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => {
                        setRemember(e.target.checked);
                        if (!e.target.checked)
                          preferences.removeItem("edu-login-email");
                      }}
                    />
                    <span className="custom-checkbox">
                      <i className="fas fa-check"></i>
                    </span>
                    Remember email
                  </label>
                  <a
                    href="#"
                    className="forgot-link"
                    onClick={(e) => {
                      e.preventDefault();

                      setShowForgotModal(true);
                    }}
                  >
                    Forgot Password?
                  </a>
                </div>
              )}

              <button
                type="submit"
                className="login-submit-btn"
                disabled={loading}
              >
                <span className="btn-text">
                  {loading ? (
                    <>
                      <i
                        className="fas fa-spinner fa-spin"
                        style={{ marginRight: "8px" }}
                      ></i>{" "}
                      Please wait...
                    </>
                  ) : mode === "login" ? (
                    "Login to Account"
                  ) : (
                    "Create Account"
                  )}
                </span>
              </button>
            </form>

            {(providers.includes("google") || providers.includes("github")) && (
              <>
                <div className="form-divider">or continue with</div>

                <div className="social-login">
                  <button
                    type="button"
                    className="social-btn"
                    disabled={!providers.includes("google")}
                    title={
                      providers.includes("google")
                        ? undefined
                        : "Provider not configured"
                    }
                    onClick={() =>
                      signIn("google", { callbackUrl: "/dashboard" })
                    }
                  >
                    <span className="social-icon google">
                      <i className="fab fa-google"></i>
                    </span>
                    Google
                  </button>
                  <button
                    type="button"
                    className="social-btn"
                    disabled={!providers.includes("github")}
                    title={
                      providers.includes("github")
                        ? undefined
                        : "Provider not configured"
                    }
                    onClick={() =>
                      signIn("github", { callbackUrl: "/dashboard" })
                    }
                  >
                    <span className="social-icon github">
                      <i className="fab fa-github"></i>
                    </span>
                    GitHub
                  </button>
                </div>
              </>
            )}
            <div className="form-footer">
              {mode === "login" ? (
                <>
                  Don&apos;t have an account?{" "}
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setMode("signup");
                    }}
                  >
                    Create Account
                  </a>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      setMode("login");
                    }}
                  >
                    Login
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="login-modal-overlay">
          <div className="login-modal">
            <div className="login-modal-header">
              <h2>Reset Password</h2>
              <button
                type="button"
                className="login-modal-close"
                onClick={() => setShowForgotModal(false)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <form onSubmit={recover} style={{ display: "grid", gap: 12 }}>
              {token ? (
                <>
                  <input
                    className="login-modal-input"
                    type="password"
                    autoComplete="new-password"
                    name="password"
                    required
                    minLength={12}
                    maxLength={128}
                    placeholder="New password (12+ characters)"
                  />
                  <input
                    className="login-modal-input"
                    type="password"
                    autoComplete="new-password"
                    name="confirm"
                    required
                    placeholder="Confirm password"
                  />
                </>
              ) : (
                <input
                  className="login-modal-input"
                  type="email"
                  name="email"
                  placeholder="Account email"
                  required
                />
              )}
              <p role="status">{notice}</p>
              <button className="btn btn-primary" disabled={sending}>
                {sending
                  ? "Please wait…"
                  : token
                    ? "Set new password"
                    : "Request reset link"}
              </button>
              <button
                type="button"
                onClick={() => {
                  reset("");
                  report("");
                  setShowForgotModal(false);
                }}
              >
                Back to login
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
