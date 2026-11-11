import { useState } from "react";
import { Check, X, ArrowRight } from "lucide-react";
import { PAIRS } from "@/data/pairs";
import { PlayButton } from "@/components/PlayButton";
import { Recorder } from "@/components/Recorder";
import { Segment } from "@/components/PracticeSettings";

const randomRound = () => {
  const p = PAIRS[Math.floor(Math.random() * PAIRS.length)];
  return { pair: p, answer: Math.random() < 0.5 ? p.a : p.b };
};

const HearIt = ({ accent, speed }) => {
  const [round, setRound] = useState(randomRound);
  const [pick, setPick] = useState(null);
  const [score, setScore] = useState({ c: 0, t: 0 });

  const choose = (w) => {
    setPick(w);
    setScore((s) => ({ c: s.c + (w === round.answer ? 1 : 0), t: s.t + 1 }));
  };
  const next = () => { setRound(randomRound()); setPick(null); };

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="eyebrow">{round.pair.sound}</p>
        <p data-testid="pairs-score" className="text-sm font-semibold">{score.c} / {score.t}</p>
      </div>
      <div className="mt-6 flex items-center gap-5">
        <PlayButton key={round.answer + round.pair.a + score.t} text={round.answer} accent={accent} speed={speed} size="lg" testId="pairs-play-btn" />
        <p className="text-muted-foreground">Which word did you hear?</p>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4">
        {[round.pair.a, round.pair.b].map((w) => (
          <button
            key={w}
            data-testid={`pairs-option-${w}`}
            disabled={!!pick}
            onClick={() => choose(w)}
            className={`flex items-center justify-center gap-2 rounded-2xl border py-8 font-serif text-3xl transition-colors ${
              pick && w === round.answer ? "border-emerald-600 bg-emerald-50" : pick === w ? "border-red-500 bg-red-50" : "border-border bg-white hover:border-stone-400"
            }`}
          >
            {w}
            {pick && w === round.answer && <Check className="text-emerald-700" />}
            {pick === w && w !== round.answer && <X className="text-red-600" />}
          </button>
        ))}
      </div>
      {pick && (
        <button data-testid="pairs-next-btn" onClick={next} className="mt-6 inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 font-semibold text-background">
          Next pair <ArrowRight size={17} />
        </button>
      )}
    </div>
  );
};

const SayIt = ({ accent, speed }) => {
  const [pi, setPi] = useState(0);
  const [side, setSide] = useState("a");
  const p = PAIRS[pi];
  const word = p[side];
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {PAIRS.map((x, i) => (
          <button key={i} data-testid={`pairs-pick-${x.a}-${x.b}`} onClick={() => setPi(i)} className={`rounded-full border px-3 py-1 text-sm ${i === pi ? "border-foreground bg-foreground text-background" : "border-border bg-white"}`}>
            {x.a} / {x.b}
          </button>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Segment testId="pairs-say-word" value={side} onChange={setSide} options={[{ value: "a", label: p.a }, { value: "b", label: p.b }]} />
        <PlayButton text={word} accent={accent} speed={speed} size="md" variant="outline" testId="pairs-say-play-btn" />
        <span className="font-mono text-sm text-muted-foreground">{p.sound}</span>
      </div>
      <p className="mb-5 mt-6 font-serif text-5xl">{word}</p>
      <Recorder key={word} target={word} testId="pairs-record" hint={`Say “${word}” clearly.`} />
    </div>
  );
};

export default function SoundPairs(props) {
  const [mode, setMode] = useState("hear");
  return (
    <div data-testid="pairs-panel">
      <Segment testId="pairs-mode" value={mode} onChange={setMode} options={[{ value: "hear", label: "Which did you hear?" }, { value: "say", label: "Say it" }]} />
      <div className="mt-8">{mode === "hear" ? <HearIt {...props} /> : <SayIt {...props} />}</div>
    </div>
  );
}
