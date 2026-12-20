"use client";
import { useState } from "react";
import { digest } from "@/lib/seal.ts";
import { T } from "./lang.tsx";
import { Weave } from "./Weave.tsx";

export function HomePlay() {
  const [name, setName] = useState("सुनीता देवी");
  return (
    <section className="play">
      <div className="play-cloth"><Weave hash={digest(name)} animate /></div>
      <div>
        <h2><T hi="एक अक्षर बदलो, बुनाई बदल जाती है" en="Change one letter and the weave changes" /></h2>
        <p><T
          hi="हर पासपोर्ट का बूटा उसकी अपनी जानकारी से बनता है। टैग का बूटा और स्क्रीन का बूटा अलग दिखे, तो जानकारी से छेड़छाड़ हुई है।"
          en="Each passport draws its motif from its own record. If the motif on the tag and the one on screen differ, the record has been altered." /></p>
        <label className="field">
          <span><T hi="यहां कोई नाम लिखकर देखें" en="Try it with any name" /></span>
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </label>
      </div>
    </section>
  );
}
