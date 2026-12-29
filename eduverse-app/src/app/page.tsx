"use client";

import Discover from "@/components/Discover";
import Link from '@/components/IntentLink';
import { useState, useEffect, useRef } from "react";
import {useOverview,useMeetings} from "@/lib/useOverview";

export default function Home() {
  const video = useRef<HTMLVideoElement>(null);
  const banner = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = banner.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        element.style.backgroundImage = "url('/images/about-banner.webp')";
        observer.disconnect();
      }
    }, { rootMargin: "500px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let visible = false;
    const sync = () => {
      if (!visible || document.hidden || motion.matches || connection?.saveData || !ready) {
        el.pause();
        return;
      }
      if (!el.src) el.src = "/videos/new-bg-video.mp4";
      void el.play().catch(() => {});
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(el);
    let ready = false;
    let timer: number;
    const afterLoad = () => {
      // Give the poster and page text a chance to paint before downloading video.
      timer = window.setTimeout(() => { ready = true; sync(); }, 700);
    };
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("load", afterLoad);
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      el.pause();
    };
  }, []);
  const stats=useOverview();
  const {meetings,notice}=useMeetings();

  function categoryMatch(value:string){return category==="All Events"||category===value}
  const [category,setCategory]=useState("All Events");
  const upcoming=meetings.filter(m=>categoryMatch(m.category||"Sessions")).slice(0,4);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? -1 : index);
  };

  return (
    <div className="page active" id="page-home">
      {/* Hero */}
      <section className="hero" id="hero">
        <picture>
          <source media="(max-width: 640px)" srcSet="/images/hero-poster-compact.webp" />
          <img className="hero-video-bg" src="/images/hero-poster.webp" fetchPriority="high" alt="" />
        </picture>
        <video ref={video} muted loop playsInline preload="none" className="hero-video-bg"
          style={{ opacity: 0 }} onPlaying={event => { event.currentTarget.style.opacity = "1"; }} />
        <div className="hero-overlay"></div>
        
        <div className="hero-particles">
          <div className="particle"></div>
          <div className="particle"></div>
          <div className="particle"></div>
          <div className="particle"></div>
        </div>
        <div className="container">
          <div className="hero-content">
            <div className="hero-badge"><span className="dot"></span> Welcome to EduVerse</div>
            <h1>Shape Your Future with <span className="gradient-text">Smart Learning</span></h1>
            <p>An immersive platform connecting students with world-class education, mentorship, and career resources to unlock unlimited potential.</p>
            <div className="hero-btns">
              <Link href="/courses" className="btn btn-primary">Explore Courses <i className="fas fa-arrow-right"></i></Link>
              <Link href="/about" className="btn btn-secondary" style={{ borderColor: "rgba(255,255,255,0.3)", color: "#fff" }}>Learn More</Link>
            </div>
            <div className="hero-stats">
              <div className="hero-stat"><h3>{stats.students}</h3><p>Registered Students</p></div>
              <div className="hero-stat"><h3>{stats.courses}</h3><p>Expert Courses</p></div>
              <div className="hero-stat"><h3>{stats.instructors}</h3><p>Instructors</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section section-light" id="features">
        <div className="container">
          <div className="section-header">
            <span className="tag"><i className="fas fa-star"></i> Why EduVerse</span>
            <h2>Everything You Need to Succeed</h2>
            <p>We combine the best resources, technology, and community to give you an unmatched learning experience.</p>
          </div>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🎓</div>
              <h3>Premium Education</h3>
              <p>Curated curriculum designed by industry leaders with hands-on projects and real-world applications.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">👨‍🏫</div>
              <h3>Expert Mentors</h3>
              <p>Learn from professionals with years of experience who provide personalized guidance and feedback.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🌐</div>
              <h3>Live Sessions</h3>
              <p>Interactive virtual meetings and webinars connecting learners globally for real-time collaboration.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🤝</div>
              <h3>Strong Network</h3>
              <p>Build meaningful professional connections that open doors to career opportunities worldwide.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📊</div>
              <h3>Track Progress</h3>
              <p>Advanced analytics and dashboards to monitor your learning journey and celebrate milestones.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Home Meetings Preview */}
      <section className="section section-dark" id="home-meetings">
        <div className="container">
          <div className="section-header">
            <span className="tag"><i className="fas fa-calendar-alt"></i> Events</span>
            <h2>Upcoming Meetings</h2>
            <p>Join live sessions, workshops, and networking events to accelerate your growth.</p>
          </div>
          <div className="meetings-tabs">
            {["All Events",...Array.from(new Set(meetings.map(m=>m.category||"Sessions")))].map(tab=><button key={tab} className={"meeting-tab "+(category===tab?"active":"")} aria-pressed={category===tab} onClick={()=>setCategory(tab)}>{tab}</button>)}
          </div>
          <div className="meetings-grid" id="homeMeetingsGrid">
            {!upcoming.length&&<p role="status">{notice||"No upcoming meetings scheduled."}</p>}
{upcoming.map(m=><Link href={"/meetings/"+m._id} key={m._id} className="meeting-card"><div className="meeting-card-body"><small>{m.category||"Sessions"}</small><h3>{m.title}</h3><p>{new Date(m.date).toLocaleString()}</p><strong>Meeting details →</strong></div></Link>)}
          </div>
          <div style={{ textAlign: "center", marginTop: "40px" }}>
            <Link href="/meetings" className="btn btn-primary">View All Meetings <i className="fas fa-arrow-right"></i></Link>
          </div>
        </div>
      </section>

      <Discover home />

      {/* CTA Banner */}
      <section className="about-banner" ref={banner}>
        <div className="container">
          <h2>Start Your Degree Journey Today</h2>
          <p>Join thousands of students who have transformed their careers through our accredited programs and industry partnerships.</p>
          <Link href="/courses" className="btn btn-gold">Apply Now <i className="fas fa-graduation-cap"></i></Link>
        </div>
      </section>

      {/* Accordion / FAQ */}
      <section className="section" id="faq">
        <div className="container">
          <div className="section-header">
            <span className="tag"><i className="fas fa-question-circle"></i> FAQ</span>
            <h2>Frequently Asked Questions</h2>
            <p>Quick answers to the most common questions about our platform and programs.</p>
          </div>
          <div style={{ maxWidth: "750px", margin: "0 auto" }}>
            {[
              { q: "Where are my bookmarks stored?", a: "Sign in to sync bookmarks and study plans across devices. Guest saves stay in this browser." },
              { q: "How do I plan my week?", a: "Select a date in My study week, then use the circle below it to mark the day complete. Weeks start on Monday." },
              { q: "How do I enroll in a course?", a: 'Simply browse our course catalog, select the program you\'re interested in, and click "Enroll Now." You\'ll be guided through a quick registration process to get started immediately.' },
              { q: "Are the courses self-paced?", a: "Plan study days around your schedule and resume enrolled courses from your dashboard." },
              { q: "Do I get a certificate after completion?", a: "Pass an enrolled course assessment to earn a digital certificate." },
              { q: "What support is available for students?", a: "Visit the Help Center, ask the Study Studio tutor or join a community discussion." }
            ].map((faq, idx) => (
              <div className={`accordion-item ${openFaq === idx ? "open" : ""}`} key={idx}>
                <div className="accordion-header" role="button" tabIndex={0} aria-expanded={openFaq===idx} onKeyDown={e=>{if(["Enter"," "].includes(e.key)){e.preventDefault();toggleFaq(idx)}}} onClick={() => toggleFaq(idx)}>
                  {faq.q} <span className="accordion-arrow"><i className="fas fa-chevron-down"></i></span>
                </div>
                <div className="accordion-body"><p>{faq.a}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section" id="cta">
        <div className="container">
          <h2>Ready to Transform Your Future?</h2>
          <p>Start your journey today.</p>
          <Link href="/courses" className="btn btn-gold">Get Started Free <i className="fas fa-rocket"></i></Link>
        </div>
      </section>
    </div>
  );
}
