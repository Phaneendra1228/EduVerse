import { readApi } from "@/lib/readApi";
import { preferences, readList } from "./preferences";
import { coursesData } from "./data";
import { useSyncExternalStore } from "react";

export const previews = coursesData.map((c) => ({
  ...c,
  _id: "preview-" + c.id,
  description: c.desc,
  image: c.img,
  instructorName: c.instructor,
  price: Number(c.price.slice(1)),
  preview: true,
}));
export type Course = Pick<
  (typeof previews)[number],
  | "_id"
  | "title"
  | "tag"
  | "description"
  | "hours"
  | "rating"
  | "reviews"
  | "image"
  | "price"
  | "instructorName"
> & { preview?: boolean };
export async function catalog(): Promise<Course[]> {
  try {
    const response = await readApi("/api/courses", {
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok && !response.headers.has("X-Catalog-Status")) {
      const data = await response.json();
      if (Array.isArray(data)) return data;
    }
  } catch {}
  return previews;
}

function subscribe(change: () => void) {
  window.addEventListener("storage", change);
  return () => window.removeEventListener("storage", change);
}
export function useList(key: string) {
  const raw = useSyncExternalStore(
    subscribe,
    () => preferences.getItem(key),
    () => null,
  );
  const items = readList(raw);
  function toggle(value: string) {
    const current = readList(preferences.getItem(key));
    preferences.setItem(
      key,
      JSON.stringify(
        current.includes(value)
          ? current.filter((i) => i !== value)
          : [...current, value],
      ),
    );
    window.dispatchEvent(new Event("storage"));
  }
  return { items, toggle };
}
