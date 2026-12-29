"use client";
import { useLearning, useStudyTime, record } from "@/lib/useLearning";
import { useLibrary } from "@/lib/useLibrary";
import { preferences } from "@/lib/preferences";
import { useState, useEffect, useRef } from "react";
import { tracks } from "./tracks";
import { Coach, Playground, Rooms, Checkpoint } from "./tools";
import { useList, previews, catalog, type Course } from "@/lib/catalog";
import "./studio.css";
const tabs = [
  "My path",
  "Tutor",
  "Code lab",
  "Interview",
  "Notes",
  "Careers",
  "Rooms",
  "Certificate",
];
const anchors = [
  "path",
  "tutor",
  "code",
  "interview",
  "notes",
  "careers",
  "rooms",
  "certificate",
];
function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d.toDateString();
}
export default function Studio() {
  const roomHash = useRef("");
  const [tab, select] = useState(0);
  const [id, choose] = useState(0);
  const [advanced, level] = useState(false);
  const notebook = useLibrary("edu-notes-" + id);
  const [savedNote, setSavedNote] = useState("");
  const [notes, write] = useState("");
  const [city, place] = useState("");
  const guest = useList("edu-tasks");
  const { data, status, reload, failed } = useLearning("studio");
  useStudyTime("studio");
  const [saving, setSaving] = useState(false);
  const [syncError, showError] = useState(false);
  const [pending, setPending] = useState<string[] | null>(null);
  useEffect(() => {
    setPending(null);
  }, [data]);
  const items =
    status === "unauthenticated" ? guest.items : (pending ?? data?.tasks ?? []);
  const { items: days, toggle: log } = useList("edu-days");
  const track = tracks[id];
  const [catalogRows,setRows]=useState<Course[]>([]);
  useEffect(()=>{catalog().then(setRows)},[]);
  const course=catalogRows.find(c=>c.tag===previews[id].tag&&!c.preview)||previews[id];
  useEffect(() => {
    const index = Number(preferences.getItem("track"));
    if (tracks[index]) choose(index);
    level(preferences.getItem("advanced") === "true");
    function syncTab() {
      const hash = location.hash.slice(1);
      if (hash === "rooms") roomHash.current = "";
      select(hash.startsWith("room=") ? 6 : Math.max(0, anchors.indexOf(hash)));
    }
    syncTab();
    window.addEventListener("hashchange", syncTab);
    return () => window.removeEventListener("hashchange", syncTab);
  }, []);
  useEffect(() => {
    write(
      notebook.guest
        ? preferences.getItem("notes" + id) || ""
        : notebook.note || "",
    );
    setSavedNote(notebook.note ? "Notes saved" : "");
  }, [id, notebook.guest, notebook.note]);
  let streak = 0;
  const start = days.includes(day()) ? 0 : 1;
  while (days.includes(day(start + streak))) streak++;
  if (status !== "unauthenticated") streak = data?.streak || 0;
  async function earn(task: string, remove = false) {
    if (status !== "unauthenticated") {
      if (!data || saving) return;
      setPending(
        remove
          ? items.filter((t) => t !== task)
          : Array.from(new Set([...items, task])),
      );
      setSaving(true);
      showError(false);
      try {
        if (!(await record({ task, remove })).ok) throw Error();
        reload();
      } catch {
        setPending(null);
        showError(true);
      } finally {
        setSaving(false);
      }
      return;
    }
    if (remove || !items.includes(task)) guest.toggle(task);
    if (!remove && !days.includes(day())) log(day());
  }
  const steps = track.slice(advanced ? 3 : 1, 5);
  const done = steps.filter((s) => items.includes(s)).length;
  const roles = [track[0] + " intern", "Junior " + track[0], track[0]];
  return (
    <main className="studio container">
      <small>EDUVERSE / STUDY STUDIO</small>
      <h1>My learning space</h1>
      {(failed || syncError) && (
        <p role="alert">
          Unable to sync progress. <button onClick={reload}>Refresh</button>
        </p>
      )}
      <div className="score">
        <strong>{items.length * 25} XP</strong>
        <strong>{streak} day streak</strong>
        {items.length > 0 && <span>★ First step</span>}
        {done === steps.length && <span>★ Path finisher</span>}
        {items.includes("code") && <span>★ Coder</span>}
        {items.includes("quiz") && <span>★ Quiz ace</span>}
      </div>
      <p>
        Earn 25 XP per new task. Complete an activity each day to keep your
        streak.{" "}
        {data
          ? "Tasks sync to your account. Save notes before switching paths."
          : "Sign in to sync tasks. Notes stay in this browser."}
      </p>
      <div className="choices">
        <label>
          Goal{" "}
          <select
            value={id}
            onChange={(e) => {
              preferences.setItem("track", e.target.value);
              choose(Number(e.target.value));
            }}
          >
            {tracks.map((t, i) => (
              <option key={i} value={i}>
                {t[0]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Experience{" "}
          <select
            value={String(advanced)}
            onChange={(e) => {
              level(e.target.value === "true");
              preferences.setItem("advanced", e.target.value);
            }}
          >
            <option value="false">Beginner</option>
            <option value="true">Project ready</option>
          </select>
        </label>
      </div>
      <div className="workspace">
        <aside>
          {tabs.map((t, i) => (
            <button
              key={t}
              aria-pressed={tab === i}
              onClick={() => {
                if (i !== tab) {
                  if (location.hash.startsWith("#room="))
                    roomHash.current = location.hash.slice(1);
                  select(i);
                  location.hash =
                    i === 6 && roomHash.current ? roomHash.current : anchors[i];
                }
              }}
            >
              {t}
            </button>
          ))}
        </aside>
        <section key={tab}>
          {tab === 0 && (
            <>
              <h2>{track[0]} path</h2>
              <p>
                {done} of {steps.length} steps completed
              </p>
              <progress value={done} max={steps.length} />
              {steps.map((s) => (
                <label className="step" key={s}>
                  <input
                    type="checkbox"
                    checked={items.includes(s)}
                    disabled={saving || (!data && status !== "unauthenticated")}
                    onChange={() => earn(s, items.includes(s))}
                  />{" "}
                  {s}
                </label>
              ))}
              <a href={"/courses/" + course._id}>{course.preview?"Preview":"Open"} {course.title} ↗</a>
            </>
          )}
          {(tab === 1 || tab === 3) && (
            <Coach
              key={id}
              track={track}
              interview={tab === 3}
              earn={() => earn("interview" + id)}
            />
          )}
          {tab === 2 && <Playground earn={() => earn("code")} />}
          {tab === 4 && (
            <>
              <h2>{course.title} notes</h2>
              <p>{course.description}</p>
              {!notebook.guest && (
                <>
                  <button
                    disabled={notebook.disabled}
                    onClick={async () => {
                      if (await notebook.save({ note: notes }))
                        setSavedNote("Notes saved");
                    }}
                  >
                    Save notes
                  </button>
                  <span role="status">{notebook.error || savedNote}</span>
                </>
              )}
              <textarea
                value={notes}
                disabled={notebook.disabled}
                maxLength={30000}
                placeholder="Write your takeaways here…"
                onChange={(e) => {
                  write(e.target.value);
                  if (notebook.guest)
                    preferences.setItem("notes" + id, e.target.value);
                  else setSavedNote("Unsaved changes");
                }}
              />
              <button
                onClick={() => {
                  const link = document.createElement("a");
                  link.href = URL.createObjectURL(
                    new Blob(
                      [
                        [
                          course.title,
                          course.description,
                          ...track.slice(1, 5),
                          track[5],
                          track[6],
                          notes,
                        ].join("\n\n"),
                      ],
                      { type: "text/plain" },
                    ),
                  );
                  link.download = track[0] + ".txt";
                  link.click();
                  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
                }}
              >
                Download guide & notes
              </button>
            </>
          )}
          {tab === 5 && (
            <>
              <h2>Career matches</h2>
              <p>
                Build evidence for your applications. {track[4]}. These links
                search current listings on LinkedIn.
              </p>
              <input
                value={city}
                onChange={(e) => place(e.target.value)}
                placeholder="City or region"
              />
              {(advanced ? roles.reverse() : roles).map((r) => (
                <a
                  className="step"
                  key={r}
                  target="_blank"
                  rel="noopener noreferrer"
                  href={
                    "https://www.linkedin.com/jobs/search/?keywords=" +
                    encodeURIComponent(r) +
                    "&location=" +
                    encodeURIComponent(city)
                  }
                >
                  {r} ↗
                </a>
              ))}
            </>
          )}
          {tab === 6 && <Rooms />}
          {tab === 7 && <Checkpoint earn={() => earn("quiz")} />}
        </section>
      </div>
    </main>
  );
}
