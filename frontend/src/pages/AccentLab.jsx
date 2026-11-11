import { useState } from "react";
import { PracticeSettings, Segment } from "@/components/PracticeSettings";
import Shadowing from "./accent/Shadowing";
import SoundPairs from "./accent/SoundPairs";
import WordStress from "./accent/WordStress";

const MODES = [
  { value: "shadow", label: "Shadowing" },
  { value: "pairs", label: "Sound pairs" },
  { value: "stress", label: "Word stress" },
];

export default function AccentLab() {
  const [mode, setMode] = useState("shadow");
  const [accent, setAccent] = useState("us");
  const [speed, setSpeed] = useState("normal");
  const [source, setSource] = useState("all");
  const props = { accent, speed, source };

  return (
    <div data-testid="accent-page">
      <p className="eyebrow">Accent Lab</p>
      <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">Sound more natural.</h1>
      <p className="mt-4 max-w-xl text-stone-600">Shadow native speakers, hear the sounds that trip learners up, and put the stress in the right place.</p>
      <div className="mt-10 space-y-4">
        <Segment testId="accent-mode" value={mode} onChange={setMode} options={MODES} />
        <PracticeSettings accent={accent} setAccent={setAccent} speed={speed} setSpeed={setSpeed} source={mode === "pairs" ? undefined : source} setSource={mode === "pairs" ? undefined : setSource} prefix="accent" />
      </div>
      <div className="rise mt-8 rounded-3xl border border-border bg-white p-6 sm:p-10">
        {mode === "shadow" && <Shadowing {...props} />}
        {mode === "pairs" && <SoundPairs {...props} />}
        {mode === "stress" && <WordStress {...props} />}
      </div>
    </div>
  );
}
