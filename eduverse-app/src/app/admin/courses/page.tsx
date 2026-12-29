"use client";
import { readApi } from "@/lib/readApi";
import Link from "next/link";
import { useState, useEffect } from "react";
import type { Course } from "@/lib/catalog";

export default function AdminCourses() {
  const [courses, set] = useState<Course[]>([]);
  const [notice, report] = useState("Loading courses…");
  useEffect(() => {
    readApi("/api/courses")
      .then(async (r) => {
        if (!r.ok || r.headers.get("X-Catalog-Status") === "offline")
          throw Error();
        const list = await r.json();
        set(list);
        report(list.length ? "" : "No courses yet.");
      })
      .catch(() => report("Course database unavailable."));
  }, []);
  async function remove(course: Course) {
    if (!confirm("Delete " + course.title + "?")) return;
    try {
      const res = await fetch("/api/courses?id=" + course._id, {
        method: "DELETE",
      });
      if (!res.ok)
        return report((await res.json()).error || "Unable to delete course.");
      set((items) => items.filter((c) => c._id !== course._id));
      report("Course deleted.");
    } catch {
      report("Could not delete course.");
    }
  }
  return (
    <div className="admin-overview-wrapper">
      <div className="admin-courses-header">
        <h1>Courses</h1>
        <Link className="btn btn-primary" href="/admin/courses/new">
          Add course
        </Link>
      </div>
      <p role="status">{notice}</p>
      {courses.map((c) => (
        <div key={c._id} className="admin-courses-header">
          <div>
            <h3>{c.title}</h3>
            <small>
              {c.tag} · ₹{c.price} · {c.hours} hours
            </small>
          </div>
          <div>
            <Link
              className="btn btn-primary"
              href={"/admin/courses/edit/" + c._id}
            >
              Edit
            </Link>{" "}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => remove(c)}
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
