"use client";

import { Globe, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import "./translate.css";

type TranslationWindow = Window & {
  googleTranslateElementInit?: () => void;
  google?: {
    translate?: {
      TranslateElement?: new (
        options: { pageLanguage: string; autoDisplay: boolean },
        id: string,
      ) => unknown;
    };
  };
};

export default function GoogleTranslate() {
  const host = useRef<HTMLDivElement>(null);
  const [attempt, retry] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [translated, setTranslated] = useState(false);
  const [requested, request] = useState(false);

  useEffect(() => {
    if (!requested && !/(?:^|;\s*)googtrans=/.test(document.cookie)) return;
    const element = host.current!;
    const api = window as TranslationWindow;
    const changed = () =>
      setTranslated(
        !!element.querySelector<HTMLSelectElement>("select")?.value ||
          document.documentElement.classList.contains("translated-ltr") || document.documentElement.classList.contains("translated-rtl"),
      );
    const timeout = window.setTimeout(() => setStatus("error"), 12000);
    function check() {
      const select = element.querySelector("select");
      if (!select || select.options.length < 2) return;
      select.setAttribute("aria-label", "Select language");
      window.clearTimeout(timeout);
      setStatus("ready");
      changed();
    }
    const observer = new MutationObserver(check);
    observer.observe(element, { childList: true, subtree: true });
    element.addEventListener("change", changed);
    changed();

    let initialized = false;
    function initialize() {
      const Translate = api.google?.translate?.TranslateElement;
      if (!Translate || initialized) return;
      initialized = true;
      try {
        new Translate({ pageLanguage: "en", autoDisplay: false }, element.id);
        check();
      } catch {
        setStatus("error");
      }
    }

    let script: HTMLScriptElement | undefined;
    if (element.querySelector("select")?.options.length) check();
    else if (api.google?.translate?.TranslateElement) initialize();
    else {
      api.googleTranslateElementInit = initialize;
      script = document.createElement("script");
      script.src =
        "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      script.onerror = () => setStatus("error");
      document.head.appendChild(script);
    }
    return () => {
      observer.disconnect();
      element.removeEventListener("change", changed);
      window.clearTimeout(timeout);
      if (api.googleTranslateElementInit === initialize)
        delete api.googleTranslateElementInit;
      script?.remove();
    };
  }, [attempt, requested]);

  function original() {
    for (const domain of ["", "; domain=" + location.hostname]) {
      document.cookie = "googtrans=; Max-Age=0; path=/" + domain;
    }
    location.reload();
  }

  return (
    <div className="language-widget notranslate" translate="no">
      <button
        type="button"
        className="language-toggle"
        onClick={() => { if (status !== "ready") request(true); }}
        popoverTarget="language-picker"
        aria-label="Choose language"
        title="Choose language"
      >
        <Globe size={20} />
      </button>
      <div
        id="language-picker"
        popover="auto"
        role="dialog"
        aria-label="Language"
      >
        <div className="language-heading">
          Language
          <button
            type="button"
            aria-label="Close language picker"
            popoverTarget="language-picker"
            popoverTargetAction="hide"
          >
            <X size={19} />
          </button>
        </div>
        <div id="google_translate_element" ref={host} />
        {status === "loading" && <p role="status">Loading languages…</p>}
        {status === "error" && (
          <div role="alert">
            <p>
              Google Translate couldn’t load. Check your connection or allow
              Google Translate for this site.
            </p>
            <button
              type="button"
              onClick={() => {
                host.current?.replaceChildren();
                setStatus("loading");
                retry((n) => n + 1);
              }}
            >
              Try again
            </button>
          </div>
        )}
        {translated && (
          <button type="button" onClick={original}>
            Restore English
          </button>
        )}
      </div>
    </div>
  );
}
