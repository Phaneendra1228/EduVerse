// Keep the current tab usable if storage is blocked or its quota is exhausted.
const fallback = new Map<string, string | null>();
export const preferences = {
  getItem(key: string) {
    if (fallback.has(key)) return fallback.get(key) ?? null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string) {
    try {
      window.localStorage.setItem(key, value);
      fallback.delete(key);
    } catch {
      fallback.set(key, value);
    }
  },
  removeItem(key: string) {
    try {
      window.localStorage.removeItem(key);
      fallback.delete(key);
    } catch {
      fallback.set(key, null);
    }
  },
};
export function readList(raw: string | null): string[] {
  try {
    const data: unknown = JSON.parse(raw || "[]");
    return Array.isArray(data)
      ? [
          ...new Set(
            data.filter((entry): entry is string => typeof entry === "string"),
          ),
        ]
      : [];
  } catch {
    return [];
  }
}
