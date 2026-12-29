import { readApi } from "@/lib/readApi";
import { useState, useEffect } from "react";
export function useOverview() {
  const [stats, set] = useState({
    students: "—",
    courses: "—",
    instructors: "—",
    graduates: "—",
  });
  useEffect(() => {
    readApi("/api/overview")
      .then(async (r) => {
        if (r.ok) set(await r.json());
      })
      .catch(() => {});
  }, []);
  return stats;
}
export type EventRow = {
  _id: string;
  date: string;
  link: string;
  title: string;
  category?: string;
  registered?: boolean;
  attendees?: number;
};
export function useMeetings() {
  const [meetings, set] = useState<EventRow[]>([]);
  const [notice, report] = useState("Loading meetings…");
  useEffect(() => {
    const controller = new AbortController();
    readApi("/api/meetings", { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok || r.headers.has("X-Meetings-Status")) throw Error();
        set(await r.json());
        report("");
      })
      .catch(() => {
        if (!controller.signal.aborted)
          report("Meetings unavailable. Please refresh.");
      });
    return () => controller.abort();
  }, []);
  return { meetings, notice };
}
