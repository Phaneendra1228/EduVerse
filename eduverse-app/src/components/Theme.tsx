"use client";
import {preferences} from "@/lib/preferences";
import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

function listen(update: () => void) {
  const refresh = () => {
    try {
      document.documentElement.classList.toggle(
        "night",
        preferences.getItem("theme") === "dark",
      );
    } catch {}
    update();
  };
  window.addEventListener("storage", refresh);
  window.addEventListener("edu-theme", update);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("edu-theme", update);
  };
}
export function useTheme() {
  const dark = useSyncExternalStore(
    listen,
    () => document.documentElement.classList.contains("night"),
    () => false,
  );
  function change(value: boolean) {
    document.documentElement.classList.toggle("night", value);
    try {
      preferences.setItem("theme", value ? "dark" : "light");
    } catch {}
    window.dispatchEvent(new Event("edu-theme"));
  }
  return [dark, change] as const;
}
export default function Theme() {
  const [dark, set] = useTheme();
  return (
    <button
      type="button"
      className="themeSwitch"
      aria-label="Dark mode"
      aria-pressed={dark}
      onClick={() => set(!dark)}
    >
      {dark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}
