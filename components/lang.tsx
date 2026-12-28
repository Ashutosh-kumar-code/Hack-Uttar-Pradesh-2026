"use client";
import { roman } from "@/lib/roman.ts";
import type { Both } from "@/lib/types.ts";

/** Both languages are rendered; CSS shows the chosen one, so switching is instant. */
export const T = ({ hi, en }: Both) => (
  <>
    <span className="hi" lang="hi">{hi}</span>
    <span className="en" lang="en">{en}</span>
  </>
);

/** A person's name: as written on the Hindi page, in Latin letters on the English one. */
export const Name = ({ name }: { name: string }) => <T hi={name} en={roman(name)} />;

export function LangToggle() {
  const flip = () => {
    const next = document.documentElement.dataset.lang === "en" ? "hi" : "en";
    document.documentElement.dataset.lang = next;
    document.documentElement.lang = next;
    document.cookie = `lang=${next};path=/;max-age=31536000;samesite=lax`;
  };
  return (
    <button type="button" className="lang" onClick={flip}>
      <span className="hi" lang="en">English</span>
      <span className="en" lang="hi">हिन्दी</span>
    </button>
  );
}
