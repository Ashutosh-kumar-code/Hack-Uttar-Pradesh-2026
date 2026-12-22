"use client";
import { useEffect, useRef, useState } from "react";
import type { Both } from "@/lib/types.ts";
import { T } from "./lang.tsx";

type Lang = "hi" | "en";

// Prefer an Indian voice; never read Hindi with an English one.
function voiceFor(lang: Lang) {
  const all = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(lang));
  return all.find((v) => /-in$/i.test(v.lang.replace("_", "-"))) ?? all[0];
}

/** Reads text aloud with the phone's own voice. Hidden when the phone has no voice for that language. */
export function Speak({ text, lang, label }: { text: string; lang: Lang; label?: Both }) {
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const mine = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const look = () => setReady(!!voiceFor(lang));
    look();
    speechSynthesis.addEventListener("voiceschanged", look);
    return () => {
      speechSynthesis.removeEventListener("voiceschanged", look);
      if (mine.current) speechSynthesis.cancel();
    };
  }, [lang]);

  // Changed words mean the old reading is out of date.
  useEffect(() => () => {
    if (!mine.current) return;
    mine.current = null;
    speechSynthesis.cancel();
    setPlaying(false);
  }, [text]);

  if (!ready || !text.trim()) return null;

  const toggle = () => {
    const stopping = playing;
    mine.current = null; // the cancelled reading's end event must not touch the next one
    speechSynthesis.cancel();
    setPlaying(false);
    if (stopping) return;
    const say = new SpeechSynthesisUtterance(text);
    say.voice = voiceFor(lang) ?? null;
    say.lang = say.voice?.lang ?? (lang === "hi" ? "hi-IN" : "en-IN");
    say.rate = 0.9;
    say.onend = say.onerror = () => {
      if (mine.current !== say) return;
      mine.current = null;
      setPlaying(false);
    };
    mine.current = say;
    setPlaying(true);
    speechSynthesis.speak(say);
  };

  return (
    <button type="button" className={`listen ${playing ? "on" : ""}`} aria-pressed={playing} onClick={toggle}>
      <svg viewBox="0 0 20 16" aria-hidden="true"><path d="M1 5h4l5-4v14l-5-4H1z" /><path className="wave" d="M13 5q2 3 0 6M15.5 2.5q4.5 5.5 0 11" /></svg>
      {playing ? <T hi="रोकें" en="Stop" /> : <T {...(label ?? { hi: "सुनें", en: "Listen" })} />}
    </button>
  );
}

/** One button per language; the page's language decides which shows. */
export const SpeakBoth = ({ text, label }: { text: Both; label?: Both }) => (
  <>
    <span className="hi"><Speak text={text.hi} lang="hi" label={label} /></span>
    <span className="en"><Speak text={text.en} lang="en" label={label} /></span>
  </>
);
