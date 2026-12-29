"use client";
import { preferences } from "@/lib/preferences";

import { useEffect, useRef } from "react";
import { useSession, signOut } from "next-auth/react";

export default function AutoLogout() {
  const { data: session, status } = useSession();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // 2 minutes in milliseconds
  const TIMEOUT_MS = 2 * 60 * 1000;

  // --- Tab/Browser Close Detection (Heartbeat Logic) ---
  // We use a localStorage heartbeat to track if ANY tab is open.
  // If all tabs are closed, the heartbeat stops. If the user returns after 10 seconds, we log them out.
  useEffect(() => {
    if (status === "unauthenticated") {
      preferences.removeItem("eduverse_last_active");
      return;
    }

    if (status === "authenticated"&&!session?.user?.email){void signOut({callbackUrl:"/login"});return;}
    if (status === "authenticated") {
      const lastActiveStr = preferences.getItem("eduverse_last_active");
      if (lastActiveStr) {
        const lastActiveTime = parseInt(lastActiveStr, 10);
        // If it's been more than 10 seconds since the last heartbeat, all tabs were closed!
        if (Date.now() - lastActiveTime > 10000) {
          preferences.removeItem("eduverse_last_active");
          signOut({ callbackUrl: "/login" });
          return;
        }
      }

      // Start the heartbeat for this tab
      preferences.setItem("eduverse_last_active", Date.now().toString());
      const heartbeat = setInterval(() => {
        preferences.setItem("eduverse_last_active", Date.now().toString());
      }, 2000);

      return () => clearInterval(heartbeat);
    }
  }, [status]);

  // --- Idle timeout ---
  useEffect(() => {
    // Only track idle time if the user is actively logged in
    if (status !== "authenticated") {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      return;
    }

    const handleLogout = () => {
      // Log the user out and redirect them to login page
      signOut({ redirect: true, callbackUrl: "/login" });
    };

    const resetTimer = () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(handleLogout, TIMEOUT_MS);
    };

    // An idle background tab must not sign out a learner active in another tab.
    const activityKey = "edu-active:" + session?.user?.email;
    let sent = 0;
    const activity = () => {
      resetTimer();
      if (Date.now() - sent >= 1000) {
        sent = Date.now();
        preferences.setItem(activityKey, String(sent));
      }
    };
    const sync = (event: StorageEvent) => {
      if (event.key === activityKey) resetTimer();
    };
    window.addEventListener("storage", sync);
    activity();

    // List of events that denote the user is active
    const events = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
    ];

    // Attach event listeners
    events.forEach((event) => {
      window.addEventListener(event, activity, { passive: true });
    });

    // Cleanup on unmount or when status changes
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      window.removeEventListener("storage", sync);
      events.forEach((event) => {
        window.removeEventListener(event, activity);
      });
    };
  }, [status, session?.user?.email]);

  return null;
}
