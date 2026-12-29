import { useSession } from "next-auth/react";
import { readApi } from "./readApi";
import { useState, useEffect, useCallback } from "react";

type Learning = {
  courses: { _id: string; title: string; hours: number; tag: string }[];
  progress: Record<string, number>;
  tasks: string[];
  streak: number;
  events: { label: string; date: string }[];
  meetings: { _id: string; title: string; date: string; link: string }[];
  week: { day: string; seconds: number }[];
};
const url = () =>
  "/api/users/learning?tz=" +
  encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone);
export function record(data: object) {
  return fetch(url(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    keepalive: true,
  });
}
export function useLearning(view: "dashboard" | "courses" | "studio" | "profile" = "dashboard") {
  const { data: session, status } = useSession();
  const email = session?.user?.email;
  const [result, set] = useState<{ email: string; data: Learning }>();
  const [failed, fail] = useState(false);
  const [version, bump] = useState(0);
  const reload = useCallback(() => bump((n) => n + 1), []);
  useEffect(() => {
    if (!email) return;
    const controller = new AbortController();
    fail(false);
    readApi(url() + "&view=" + view, { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data = await r.json();
        if (!controller.signal.aborted) set({ email, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    window.addEventListener("focus", reload);
    return () => {
      controller.abort();
      window.removeEventListener("focus", reload);
    };
  }, [email, version, reload, view]);
  useEffect(() => {
    if (!email) return;
    const midnight = new Date();
    midnight.setHours(24, 0, 1, 0);
    const timer = window.setTimeout(reload, Math.max(0, midnight.getTime() - Date.now()));
    return () => window.clearTimeout(timer);
  }, [email, version, reload]);
  return {
    data: result?.email === email ? result?.data : undefined,
    failed,
    reload,
    status,
  };
}

export function useStudyTime(source?: string) {
  const { status } = useSession();
  useEffect(() => {
    if (!source || status !== "authenticated") return;
    let last = Date.now(),
      active = 0,
      previous = Date.now();
    const touch = () => {
      last = Date.now();
    };
    const interval = setInterval(() => {
      const now = Date.now();
      if (!document.hidden && now - last <= 120000 && now - previous < 5000)
        active += now - previous;
      previous = now;
      if (active >= 30000) {
        active -= 30000;
        void record(
          source === "studio" ? { studio: true } : { courseId: source },
        ).catch(() => {});
      }
    }, 1000);
    const events = ["pointerdown", "keydown", "scroll", "touchstart", "focus"];
    events.forEach((event) => window.addEventListener(event, touch));
    return () => {
      clearInterval(interval);
      events.forEach((event) => window.removeEventListener(event, touch));
    };
  }, [source, status]);
}
