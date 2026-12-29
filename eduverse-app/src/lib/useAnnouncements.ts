import { readApi } from "@/lib/readApi";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

type Notice = {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  link: string;
  type: string;
  isRead: boolean;
};

export function useAnnouncements() {
  const { data: session } = useSession();
  const email = session?.user?.email;
  const [alerts, setAlerts] = useState(true);
  const [notifications, set] = useState<Notice[]>([]);
  const [failed, fail] = useState(false);

  useEffect(() => {
    set([]);
    fail(false);
    if (!email) {
      setAlerts(true);
      return;
    }
    const controller = new AbortController();
    async function load() {
      try {
        const res = await readApi("/api/users/notifications", {
          signal: controller.signal,
        });
        if (!res.ok) throw Error();
        const { notifications, alerts } = await res.json();
        if (!controller.signal.aborted) {
          setAlerts(alerts);
          set(alerts ? notifications : []);
          fail(false);
        }
      } catch {
        if (!controller.signal.aborted) fail(true);
      }
    }
    void load();
    window.addEventListener("focus", load);
    window.addEventListener("edu-read", load);
    return () => {
      controller.abort();
      window.removeEventListener("focus", load);
      window.removeEventListener("edu-read", load);
    };
  }, [email]);
  async function markAllAsRead() {
    try {
      const res = await fetch("/api/users/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: notifications.map((n) => n.id) }),
      });
      if (!res.ok) throw Error();
      set(notifications.map((n) => ({ ...n, isRead: true })));
      window.dispatchEvent(new Event("edu-read"));
    } catch {
      fail(true);
    }
  }
  return {
    alerts,
    notifications,
    failed,
    markAllAsRead,
    unreadCount: notifications.filter((n) => !n.isRead).length,
  };
}
