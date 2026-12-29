"use client";
import { readApi } from "@/lib/readApi";
import React, { useEffect, useState } from "react";

import { useLearning } from "@/lib/useLearning";
import Link from '@/components/IntentLink';
export default function DossierPage() {
  const { data, failed } = useLearning("courses");
  const [resume, set] = useState<Record<string, string>>({});
  const [notice, report] = useState("Loading résumé…");
  useEffect(() => {
    readApi("/api/users/resume")
      .then(async (r) => {
        if (!r.ok) {
          report(
            r.status === 401
              ? "Sign in to see your dossier."
              : "Résumé unavailable.",
          );
          return;
        }
        const { resume } = await r.json();
        set(resume || {});
        report(resume ? "" : "Save a résumé to see your checklist.");
      })
      .catch(() => report("Résumé unavailable."));
  }, []);
  const sections = [
    ["Contact", "name", "email", "phone"],
    ["Education", "degree", "college", "year"],
    ["Skills", "skills"],
    ["Experience", "exp"],
    ["Objective", "objective"],
  ];
  const checks = sections.map(([label, ...keys]) => ({
    label,
    done: keys.every((key) => resume[key]?.trim()),
  }));
  const percent = checks.filter((c) => c.done).length * 20;
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  return (
    <div className="page active" id="page-dossier">
      <div
        className="page-header"
        style={{ backgroundImage: "var(--about-banner-image)" }}
      >
        <div className="container">
          <h1>My Dossier</h1>
          <p>Track your résumé and course progress.</p>
        </div>
      </div>
      <section className="section section-light">
        <div className="container">
          <p style={{ marginBottom: 20 }}>{notice}</p>
          <div className="dossier-grid">
            <div className="ats-guide">
              <h3>Résumé completeness</h3>
              <p>
                <Link href="/resume">Edit résumé</Link> · Include relevant
                keywords and use clear headings for applicant tracking systems.
              </p>
              <div className="ats-meter">
                <svg viewBox="0 0 200 120">
                  <defs>
                    <linearGradient
                      id="atsGrad"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor="#ff6b6b" />
                      <stop offset="33%" stopColor="#f9ca24" />
                      <stop offset="66%" stopColor="#55efc4" />
                      <stop offset="100%" stopColor="#00cec9" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 20 100 A 80 80 0 0 1 180 100"
                    fill="none"
                    stroke="rgba(108,92,231,0.1)"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 20 100 A 80 80 0 0 1 180 100"
                    fill="none"
                    stroke="url(#atsGrad)"
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray="251"
                    strokeDashoffset={251 * (1 - percent / 100)}
                    id="atsArc"
                  />
                </svg>
                <div className="ats-score">{percent}%</div>
              </div>
              <ul className="ats-criteria">
                {checks.map((c) => (
                  <li key={c.label}>
                    <span>{c.label}</span>
                    <span>{c.done ? "Complete" : "Missing details"}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="skills-panel">
              <h3>Course progress</h3>
              {failed
                ? "Unable to load your courses."
                : data && !data.courses.length
                  ? "No enrolled courses yet."
                  : data?.courses.map((c) => (
                      <SkillBar
                        key={c._id}
                        name={c.title}
                        percent={data.progress[c._id] || 0}
                        isClient={isClient}
                      />
                    ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function SkillBar({
  name,
  percent,
  isClient,
}: {
  name: string;
  percent: number;
  isClient: boolean;
}) {
  return (
    <div className="skill-bar">
      <div className="skill-bar-header">
        <span>{name}</span>
        <span>{percent}%</span>
      </div>
      <div className="skill-bar-track">
        <div
          className="skill-bar-fill"
          style={{
            width: isClient ? `${percent}%` : "0",
            transition: "width 1s ease 0.2s",
          }}
        ></div>
      </div>
    </div>
  );
}
