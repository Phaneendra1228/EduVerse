"use client";
import { useEffect, useState } from "react";
import Link from '@/components/IntentLink';
import CourseCard from "./CourseCard";
import {
  ArrowRight,
  Bookmark,
  Search,
  Check,
  CodeXml,
  ChartNoAxesCombined,
  Smartphone,
  Cloud,
  ShieldCheck,
  PenTool,
} from "lucide-react";
import { useLibrary } from "@/lib/useLibrary";
import { catalog, previews, type Course } from "@/lib/catalog";

const icons = [
  CodeXml,
  ChartNoAxesCombined,
  Smartphone,
  Cloud,
  ShieldCheck,
  PenTool,
];
const names = [
  "Web Development",
  "Data Science",
  "Mobile Apps",
  "Cloud & DevOps",
  "Cybersecurity",
  "UI/UX Design",
];

function Planner() {
  const [today, setToday] = useState<Date>();
  useEffect(() => {
    const update = () => setToday(new Date());
    update();
    const id = setInterval(update, 60000);
    return () => clearInterval(id);
  }, []);
  const monday = new Date(today?.getTime() ?? 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const { items, toggle, guest, disabled, error } = useLibrary(
    today ? "edu-week-" + monday.toDateString() : "",
  );
  if (!today) return null;
  return (
    <section id="planner" className="ev-plan">
      <div>
        <h2>My study week</h2>
        <p>Pick your study days, then check them off as you go.</p>
        <small>
          {error || (guest ? "Saved in this browser" : "Account study plan")} ·{" "}
          {items.filter((i) => i.startsWith("done")).length} of{" "}
          {items.filter((i) => i.startsWith("plan")).length} days complete
        </small>
      </div>
      <div className="ev-days">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((name, i) => {
          const date = new Date(monday);
          date.setDate(date.getDate() + i);
          const plan = "plan" + i,
            done = "done" + i;
          const active = items.includes(plan),
            finished = items.includes(done);
          return (
            <div key={name}>
              <button
                aria-label={"Plan " + name}
                aria-pressed={active}
                disabled={disabled || finished}
                onClick={() => toggle(plan)}
              >
                {name}
                <strong>{date.getDate()}</strong>
              </button>
              <button
                aria-label={"Complete " + name}
                aria-pressed={finished}
                disabled={disabled || !active}
                onClick={() => toggle(done)}
              >
                {finished ? <Check size={16} /> : "○"}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function Discover({ home = false }: { home?: boolean }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, wait] = useState(true);
  const [search, setSearch] = useState("");
  const [tag, setTag] = useState("");
  const [saved, setSaved] = useState(false);
  const [sort, setSort] = useState("");
  const { items, toggle, disabled, error, guest } = useLibrary("edu-saved");
  const key = (c: Course) => (guest ? c.title : c._id);
  useEffect(() => {
    if (!home) setSearch(new URLSearchParams(location.search).get("q") || "");
    catalog().then((data) => {
      setCourses(data);
      wait(false);
      setTag((current) => (data.some((c) => c.tag === current) ? current : ""));
    });
  }, [home]);
  const categories = Array.from(
    new Set(courses.map((c) => c.tag).filter(Boolean)),
  );
  const savedCourses = courses.filter((c) => items.includes(key(c)));
  const filtered = courses.filter(
    (c) =>
      (!tag || c.tag === tag) &&
      (!saved || items.includes(key(c))) &&
      [c.title, c.tag, c.description, c.instructorName]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  if (sort)
    filtered.sort((a, b) =>
      sort === "rating" ? b.rating - a.rating : a.hours - b.hours,
    );
  function reset() {
    setSort("");
    setTag("");
    setSaved(false);
    setSearch("");
  }
  return (
    <section className="section section-light discovery">
      <div className="container">
        {home && (
          <div className="section-header">
            <span className="tag">Explore by category</span>
            <h2>Our Courses</h2>
            <Link href="/courses">
              View all courses <ArrowRight size={16} />
            </Link>
          </div>
        )}
        <div className="ev-topics">
          {categories.map((category) => {
            const i = previews.findIndex((c) => c.tag === category);
            const Icon = icons[i] ?? CodeXml;
            return (
              <button
                key={category}
                aria-pressed={tag === category}
                onClick={() => {
                  reset();
                  setTag(tag === category ? "" : category);
                  document.getElementById("catalog")?.scrollIntoView();
                }}
              >
                <span>
                  <Icon size={27} />
                </span>
                {names[i] ?? category}
              </button>
            );
          })}
        </div>
        <section id="catalog">
          <div className="ev-row">
            <h2>{saved ? "Saved courses" : tag || "All courses"}</h2>
            <button
              aria-pressed={saved}
              onClick={() => {
                reset();
                setSaved(!saved);
              }}
            >
              <Bookmark size={17} />
              Saved ({savedCourses.length})
            </button>
          </div>
          <div className="ev-tools">
            <label>
              <Search size={19} />
              <input
                type="search"
                aria-label="Search courses"
                placeholder="Search by course, skill or instructor"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <select
              aria-label="Sort courses"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="">Recommended</option>
              <option value="rating">Highest rated</option>
              <option value="time">Shortest first</option>
            </select>
            {(tag || search || saved || sort) && (
              <button onClick={reset}>Clear filters</button>
            )}
          </div>
          {saved && (
            <p>
              {guest
                ? "Guest bookmarks stay in this browser."
                : "Bookmarks sync to your account."}{" "}
              {items.some((t) => !courses.some((c) => key(c) === t))
                ? "Some saved courses are unavailable in this catalog."
                : ""}
            </p>
          )}
          {loading && <p>Loading courses…</p>}
          {error && <p role="alert">{error}</p>}
          {courses[0]?.preview && (
            <p role="alert">Catalog offline. Showing practice previews only.</p>
          )}
          {!loading && !filtered.length && (
            <p role="status">
              {saved && !savedCourses.length
                ? "Use the bookmark on a course to save it here."
                : "No matches. Try another skill or clear the filters."}
            </p>
          )}
          <div className="courses-grid">
            {filtered.map((c) => (
              <article key={c._id}>
                <CourseCard course={c} />
                <button
                  aria-label={"Save " + c.title}
                  aria-pressed={items.includes(key(c))}
                  disabled={disabled || !!c.preview}
                  onClick={() => toggle(key(c))}
                >
                  <Bookmark
                    size={19}
                    fill={items.includes(key(c)) ? "currentColor" : "none"}
                  />
                </button>
              </article>
            ))}
          </div>
        </section>
        <div className="studioCall">
          <div>
            <h2>Study studio</h2>
            <p>
              Choose a learning path, practice coding or prepare for an
              interview.
            </p>
          </div>
          <Link href="/studio" className="btn btn-primary">
            Open studio →
          </Link>
        </div>
        <Planner />
      </div>
    </section>
  );
}
