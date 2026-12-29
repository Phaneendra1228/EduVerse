import { useEffect, useState } from "react";

export function useSidebar(id: string) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const trigger = document.querySelector<HTMLButtonElement>(`button[aria-controls="${id}"]`);
    const panel = document.getElementById(id);
    const desktop = matchMedia("(min-width: 769px)");
    const close = () => setOpen(false);
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    panel?.querySelector<HTMLElement>("a,button")?.focus({ preventScroll: true });
    desktop.addEventListener("change", close);
    document.addEventListener("keydown", escape);
    return () => {
      desktop.removeEventListener("change", close);
      document.removeEventListener("keydown", escape);
      if (panel?.contains(document.activeElement) || document.activeElement === document.body)
        trigger?.focus({ preventScroll: true });
    };
  }, [id, open]);
  return [open, setOpen] as const;
}
