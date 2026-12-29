import { readApi } from "@/lib/readApi";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { useList } from "./catalog";
export function useLibrary(key: string) {
  const { data, status } = useSession();
  const local = useList(key);
  const guest = status === "unauthenticated";
  const scope = JSON.stringify([key, data?.user?.email]);
  const [doc, set] = useState<{
    scope: string;
    items: string[];
    note: string;
  }>();
  const [busy, wait] = useState(false),
    [error, report] = useState("");
  const url = "/api/users/library?key=" + encodeURIComponent(key);
  useEffect(() => {
    if (status !== "authenticated" || !key) return;
    const controller = new AbortController();
    report("");
    readApi(url, { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const d = await r.json();
        if (!controller.signal.aborted) set({ ...d, scope });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          report("Unable to sync. Reload to retry.");
      });
    return () => controller.abort();
  }, [scope, url, status, key]);
  const current = scope === doc?.scope ? doc : undefined;
  const items = guest ? local.items : current?.items || [];
  async function save(body: object) {
    if (!current || busy) return false;
    wait(true);
    report("");
    try {
      const r = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        keepalive: true,
      });
      if (!r.ok) throw Error();
      const d = await r.json();
      set({ ...current, ...body, ...d });
      return true;
    } catch {
      report("Changes could not be saved. Please retry.");
      return false;
    } finally {
      wait(false);
    }
  }
  async function toggle(value: string) {
    if (guest) {
      local.toggle(value);
      return true;
    }
    return save({ value, add: !items.includes(value) });
  }
  return {
    guest,
    items,
    toggle,
    save,
    note: current?.note,
    disabled: !guest && (!current || busy),
    error,
  };
}
