import Link from "next/link";
import { T } from "@/components/lang.tsx";

export default function NotFound() {
  return (
    <div className="page empty">
      <h1><T hi="यह पासपोर्ट नहीं मिला" en="No passport at this address" /></h1>
      <p><T hi="टैग का नंबर दोबारा देखें। नंबर सही है और फिर भी नहीं खुलता, तो टैग नकली हो सकता है।" en="Check the number on the tag. If it is correct and still does not open, the tag may be fake." /></p>
      <Link className="btn" href="/"><T hi="पहले पन्ने पर जाएं" en="Go to the home page" /></Link>
    </div>
  );
}
