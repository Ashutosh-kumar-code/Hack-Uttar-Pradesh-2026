"use client";
import { useEffect, useRef, useState } from "react";
import { T } from "./lang.tsx";

const LIMIT = 60;
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void; start(): void; stop(): void;
};

/** Keeps the maker's voice, and turns it into text in the browser when the server cannot. */
export function Recorder({ serverSpeech, onDone }: { serverSpeech: boolean; onDone: (voice: Blob | null, text: string) => void }) {
  const [on, setOn] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [heard, setHeard] = useState("");
  const [problem, setProblem] = useState(false);
  const bars = useRef<HTMLDivElement>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const dropRef = useRef<(() => void) | null>(null);

  useEffect(() => () => dropRef.current?.(), []);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [on]);
  useEffect(() => {
    if (seconds >= LIMIT) stopRef.current?.();
  }, [seconds]);

  async function start() {
    setProblem(false);
    setHeard("");
    setSeconds(0);
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Speech = serverSpeech ? undefined : (w.SpeechRecognition ?? w.webkitSpeechRecognition);
    // Android gives the microphone to one listener at a time.
    const textOnly = Boolean(Speech) && /Android/i.test(navigator.userAgent);

    let stream: MediaStream | null = null;
    let recorder: MediaRecorder | null = null;
    let audio: AudioContext | null = null;
    let frame = 0;
    const chunks: Blob[] = [];
    if (!textOnly) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 });
      } catch {
        stream?.getTracks().forEach((t) => t.stop());
        return setProblem(true);
      }
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.start();
      audio = new AudioContext();
      const meter = audio.createAnalyser();
      meter.fftSize = 64;
      audio.createMediaStreamSource(stream).connect(meter);
      const levels = new Uint8Array(meter.frequencyBinCount);
      const draw = () => {
        meter.getByteFrequencyData(levels);
        [...(bars.current?.children ?? [])].forEach((b, i) => ((b as HTMLElement).style.transform = `scaleY(${0.08 + levels[i] / 270})`));
        frame = requestAnimationFrame(draw);
      };
      draw();
    }

    let text = "";
    let active = true;
    let speech: Recognition | null = null;
    if (Speech) {
      speech = new Speech();
      speech.lang = "hi-IN";
      speech.continuous = true;
      speech.interimResults = true;
      speech.onresult = (e) => {
        text = Array.from(e.results, (r) => r[0].transcript).join(" ").trim();
        setHeard(text);
      };
      try {
        speech.start();
      } catch {
        speech = null;
      }
    }

    const release = () => {
      active = false;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      void audio?.close();
      setOn(false);
    };
    dropRef.current = () => {
      if (!active) return;
      speech?.stop();
      release();
    };
    stopRef.current = async () => {
      if (!active) return;
      active = false;
      setOn(false);
      const recorded = recorder && new Promise<Blob>((done) => {
        recorder.onstop = () => done(new Blob(chunks, { type: recorder.mimeType }));
        recorder.stop();
      });
      // The last words arrive after stop(); give them a moment.
      const settled = speech && new Promise<void>((done) => {
        speech.onend = done;
        setTimeout(done, 1500);
        speech.stop();
      });
      const voice = (await recorded) || null;
      await settled;
      release();
      onDone(voice, text);
    };
    setOn(true);
  }

  return (
    <div className={`recorder ${on ? "is-on" : ""}`}>
      <div className="threads" ref={bars} aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} />)}</div>
      <button type="button" className="mic" onClick={() => (on ? stopRef.current?.() : start())}>
        {on ? <T hi="बस, हो गया" en="Done speaking" /> : <T hi="बोलना शुरू करें" en="Start speaking" />}
      </button>
      <p className="heard" aria-live="polite">
        {on ? heard || <T hi={`सुन रहे हैं… ${LIMIT - seconds} सेकंड बाकी`} en={`Listening… ${LIMIT - seconds} seconds left`} /> : null}
        {problem && <T hi="माइक नहीं खुला। ब्राउज़र में माइक की इजाज़त दें, या नीचे लिख दें।" en="The microphone did not open. Allow it in the browser, or type below." />}
      </p>
    </div>
  );
}
