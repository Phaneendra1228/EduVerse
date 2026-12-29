"use client";
import {useOverview} from "@/lib/useOverview";
export default function AboutPage(){
const stats=useOverview();
  return (
    <div className="page active" id="page-about">
      <link rel="preload" as="image" href="/images/about-banner-compact.webp" media="(max-width: 640px)" fetchPriority="high" />
      <div className="page-header" style={{ backgroundImage: "var(--about-banner-image)" }}>
        <div className="container">
          <h1>About EduVerse</h1>
          <p>Empowering the next generation of learners through innovation, technology, and personalized experiences.</p>
        </div>
      </div>
      <section className="section section-light">
        <div className="container">
          <div className="stats-row">
            <div className="stat-card" style={{ background: "rgba(108,92,231,0.06)", borderColor: "rgba(108,92,231,0.12)" }}>
              <h3 style={{ color: "var(--primary)" }}>{stats.students}</h3>
              <p style={{ color: "var(--text-body)" }}>Registered Students</p>
            </div>
            <div className="stat-card" style={{ background: "rgba(0,206,201,0.06)", borderColor: "rgba(0,206,201,0.12)" }}>
              <h3 style={{ color: "var(--accent)" }}>{stats.instructors}</h3>
              <p style={{ color: "var(--text-body)" }}>Expert Instructors</p>
            </div>
            <div className="stat-card" style={{ background: "rgba(249,202,36,0.06)", borderColor: "rgba(249,202,36,0.12)" }}>
              <h3 style={{ color: "var(--gold-dark)" }}>{stats.courses}</h3>
              <p style={{ color: "var(--text-body)" }}>Courses Available</p>
            </div>
            <div className="stat-card" style={{ background: "rgba(108,92,231,0.06)", borderColor: "rgba(108,92,231,0.12)" }}>
              <h3 style={{ color: "var(--primary)" }}>{stats.graduates}</h3>
              <p style={{ color: "var(--text-body)" }}>Course Graduates</p>
            </div>
          </div>
          <div style={{ maxWidth: "800px", margin: "64px auto 0", textAlign: "center" }}>
            <h2 style={{ fontSize: "2rem", marginBottom: "16px" }}>Our Mission</h2>
            <p style={{ fontSize: "1.05rem", color: "var(--text-body)", lineHeight: 1.9 }}>
              At EduVerse, we believe education is the foundation of progress. Our mission is to democratize world-class learning by providing accessible, engaging, and industry-relevant courses that empower students to build successful careers. We combine cutting-edge technology with expert instruction to create a learning environment that inspires curiosity and drives results.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
