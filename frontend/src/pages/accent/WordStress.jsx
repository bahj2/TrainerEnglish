import { useEffect, useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PlayButton } from "@/components/PlayButton";

export default function WordStress({ accent, speed, source }) {
  const [items, setItems] = useState(null);
  const [idx, setIdx] = useState(0);
  const [pick, setPick] = useState(null);
  const [correct, setCorrect] = useState(0);

  const load = async () => {
    const { data } = await api.get("/drill/stress", { params: { source, n: 10 } });
    if (data.fallback) toast("No saved words yet — using all words.");
    setItems(data.items);
    setIdx(0);
    setPick(null);
    setCorrect(0);
  };

  useEffect(() => { load(); }, [source]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!items) return <p className="text-muted-foreground">Loading words…</p>;
  if (idx >= items.length)
    return (
      <div data-testid="stress-summary" className="text-center">
        <p className="eyebrow">Round complete</p>
        <p data-testid="stress-final-score" className="mt-3 font-serif text-6xl">{correct} / {items.length}</p>
        <button data-testid="stress-restart-btn" onClick={load} className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
          <RotateCcw size={16} /> New round
        </button>
      </div>
    );

  const w = items[idx];
  const choose = (i) => {
    setPick(i);
    if (i === w.stress_index) setCorrect((c) => c + 1);
  };
  const next = () => {
    if (idx + 1 >= items.length) api.post("/progress", { kind: "stress", correct, total: items.length });
    setIdx(idx + 1);
    setPick(null);
  };

  return (
    <div data-testid="stress-panel">
      <p className="eyebrow">Word {idx + 1} of {items.length}</p>
      <div className="mt-6 flex items-center gap-5">
        <PlayButton key={w.id + idx} text={w.word} accent={accent} speed={speed} size="lg" testId="stress-play-btn" />
        <p className="text-muted-foreground">Listen, then tap the stressed syllable.</p>
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        {w.syllables.map((s, i) => {
          const state = pick === null ? "" : i === w.stress_index ? "border-emerald-600 bg-emerald-50 text-emerald-800" : pick === i ? "border-red-500 bg-red-50 text-red-700" : "opacity-50";
          return (
            <button
              key={i}
              data-testid={`stress-syllable-${i}`}
              disabled={pick !== null}
              onClick={() => choose(i)}
              className={`min-w-[5rem] rounded-2xl border border-border bg-white px-5 py-5 font-serif text-3xl transition-[transform,background-color] hover:-translate-y-0.5 ${state}`}
            >
              {pick !== null && i === w.stress_index ? s.toUpperCase() : s}
            </button>
          );
        })}
      </div>
      {pick !== null && (
        <div className="rise mt-6">
          <p data-testid="stress-feedback" className="font-mono text-sm">
            {pick === w.stress_index ? "Correct — " : "Not quite — "}
            <span className="text-primary">{w.stress}</span> · {accent === "us" ? w.us : w.uk}
          </p>
          <button data-testid="stress-next-btn" onClick={next} className="mt-5 inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 font-semibold text-background">
            Next <ArrowRight size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
