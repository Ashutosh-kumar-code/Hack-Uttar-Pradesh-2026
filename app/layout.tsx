import type { Metadata, Viewport } from "next";
import { Mukta, Rozha_One } from "next/font/google";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { Nav } from "@/components/Nav.tsx";
import { Sender } from "@/components/Sender.tsx";
import { T } from "@/components/lang.tsx";
import "./globals.css";

const display = Rozha_One({ weight: "400", subsets: ["devanagari", "latin"], variable: "--display" });
const body = Mukta({ weight: ["400", "600", "700"], subsets: ["devanagari", "latin"], variable: "--body" });

export const metadata: Metadata = {
  title: { default: "Hunar Passport", template: "%s | Hunar Passport" },
  description: "उत्तर प्रदेश के कारीगरों के हाथ के काम का बोलकर बना, मुहर लगा पासपोर्ट। Spoken, sealed passports for handmade work from Uttar Pradesh.",
};
export const viewport: Viewport = { themeColor: "#0d3a2f" };

export default async function Layout({ children }: { children: ReactNode }) {
  const lang = (await cookies()).get("lang")?.value === "en" ? "en" : "hi";
  return (
    <html lang={lang} data-lang={lang} className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <body>
        <Nav />
        <Sender />
        <main>{children}</main>
        <footer className="foot"><p><T hi="उत्तर प्रदेश के 75 ज़िलों के कारीगरों के लिए।" en="For makers across the 75 districts of Uttar Pradesh." /></p></footer>
      </body>
    </html>
  );
}
