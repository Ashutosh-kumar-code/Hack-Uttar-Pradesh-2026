"use client";
import { useEffect } from "react";
import { flush } from "./outbox.ts";

const SOONEST = 3_000;
const LATEST = 60_000;

/**
 * Tries again when the page opens, the network returns, or the maker comes back to the tab.
 * Phones say "online" before requests get through, so a failed try is repeated, less often each time.
 */
export function Sender() {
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
      wait = SOONEST;
      void go();
    };
    now();
    addEventListener("online", now);
    document.addEventListener("visibilitychange", now);
    return () => {
      gone = true;
      clearTimeout(timer);
      removeEventListener("online", now);
      document.removeEventListener("visibilitychange", now);
    };
  }, []);
  return null;
}
