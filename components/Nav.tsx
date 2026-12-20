"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LangToggle, T } from "./lang.tsx";

const LINKS = [
  { href: "/new", hi: "नया पासपोर्ट", en: "New passport" },
  { href: "/mine", hi: "मेरा सामान", en: "My work" },
  { href: "/find", hi: "टैग जांचें", en: "Check a tag" },
  { href: "/verify", hi: "समिति", en: "Reviewers" },
];

export function Nav() {
  const path = usePathname();
  return (
    <header className="nav">
      <Link href="/" className="brand"><T hi="हुनर पासपोर्ट" en="Hunar Passport" /></Link>
      <nav>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}><T hi={l.hi} en={l.en} /></Link>
        ))}
      </nav>
      <LangToggle />
    </header>
  );
}
