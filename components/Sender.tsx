"use client";
import { useEffect, useState } from "react";
import { T } from "./lang.tsx";
import { flush } from "./outbox.ts";

const SOONEST = 3_000;
const LATEST = 60_000;

/**
 * Tries again when the page opens, the network returns, or the maker comes back to the tab.
 * Phones say "online" before requests get through, so a failed try is repeated, less often each time.
 * Also keeps the maker's pages on the phone (public/sw.js) and says when there is no network.
 */
export function Sender() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    // A page kept on the phone was saved in whichever language was chosen then.
    const lang = document.cookie.match(/(?:^|; )lang=(hi|en)/)?.[1];
    if (lang && lang !== document.documentElement.dataset.lang) {
      document.documentElement.dataset.lang = lang;
      document.documentElement.lang = lang;
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let wait = SOONEST;
    let gone = false;
    const go = async () => {
      clearTimeout(timer);
      const ready = document.visibilityState === "visible" && navigator.onLine;
      const left = ready && (await flush());
      if (gone) return;
      clearTimeout(timer);
      timer = setTimeout(go, left ? wait : LATEST);
      wait = left ? Math.min(wait * 2, LATEST) : SOONEST;
    };
    const now = () => {
      setOffline(!navigator.onLine);
      wait = SOONEST;
      void go();
    };
    const lost = () => setOffline(true);
    now();
    addEventListener("online", now);
    addEventListener("offline", lost);
    document.addEventListener("visibilitychange", now);
    return () => {
      gone = true;
      clearTimeout(timer);
      removeEventListener("online", now);
      removeEventListener("offline", lost);
      document.removeEventListener("visibilitychange", now);
    };
  }, []);

  if (!offline) return null;
  return (
    <p className="offline" role="status">
      <T hi="नेटवर्क नहीं है। पासपोर्ट बनाते रहिए, नेटवर्क आते ही चला जाएगा।" en="No network. Keep going: passports are sent when it returns." />
    </p>
  );
}
