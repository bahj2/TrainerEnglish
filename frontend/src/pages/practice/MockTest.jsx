import { useEffect, useRef, useState } from "react";
import { saveHistory, newMockId } from "@/lib/history";
import { ArrowRight, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { PracticeRunner } from "./PracticeRunner";

const ORDER = ["listening", "reading", "writing", "speaking"];
const LABEL = { listening: "Listening", reading: "Reading", writing: "Writing", speaking: "Speaking" };

const overallOf = (exam, scores) => {
  const v = Object.values(scores).map((s) => s.score).filter((s) => s !== null && s !== undefined).map(Number);
  if (!v.length) return null;
  const avg = v.reduce((a, b) => a + b, 0) / v.length;
  return exam === "ielts" ? Math.round(avg * 2) / 2 : exam === "toefl" ? Math.round(avg) : 5 * Math.round(avg / 5);
};

export const MockTest = ({ exam, onExit }) => {
  const [step, setStep] = useState(0);
  const [scores, setScores] = useState({});
  const [sectionDone, setSectionDone] = useState(false);
  const [mockId] = useState(newMockId);
  const saved = useRef(false);
  const skill = ORDER[step];
  useEffect(() => {
    if (step < ORDER.length || saved.current) return;
    saved.current = true;
    saveHistory({ exam, skill: "full", score: overallOf(exam, scores), detail: "4 sections", title: `Full ${exam.toUpperCase()} mock test`, mock_id: mockId,
      review: { sections: ORDER.map((k) => ({ skill: k, score: scores[k]?.score ?? null, detail: scores[k]?.detail || "" })) } });
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  const fmt = (v) => (v === null || v === undefined ? "—" : exam === "ielts" ? Number(v).toFixed(1) : v);

  if (step >= ORDER.length) {
    return (
      <div data-testid="mock-summary" className="rise rounded-3xl bg-foreground p-8 text-background">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">Mock test complete</p>
        <p data-testid="mock-overall" className="mt-3 font-serif text-7xl">{fmt(overallOf(exam, scores))}</p>
        <p className="text-stone-300">Estimated overall {exam.toUpperCase()}</p>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {ORDER.map((k) => (
            <div key={k}><p data-testid={`mock-score-${k}`} className="font-serif text-4xl">{fmt(scores[k].score)}</p><p className="text-xs uppercase tracking-wider text-stone-400">{LABEL[k]} · {scores[k].detail}</p></div>
          ))}
        </div>
        <p lang="km" className="mt-6 font-khmer text-sm text-stone-300">មើល "Where to improve next" នៅទំព័រ Exam Prep ដើម្បីដឹងថាត្រូវកែលម្អផ្នែកណាមុន។</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/history" data-testid="mock-history-link" className="rounded-full border border-stone-600 px-6 py-3 font-semibold">See my score history</Link>
          <Link to="/exam" data-testid="mock-exam-link" className="rounded-full bg-primary px-6 py-3 font-semibold">See where to improve</Link>
          <button data-testid="mock-exit-btn" onClick={onExit} className="rounded-full border border-stone-600 px-6 py-3 font-semibold">Back to practice</button>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="mock-test">
      <div className="flex flex-wrap items-center gap-2">
        {ORDER.map((k, i) => (
          <span key={k} data-testid={`mock-step-${k}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${i === step ? "bg-foreground text-background" : i < step ? "bg-emerald-50 text-emerald-800" : "bg-muted text-muted-foreground"}`}>
            {i + 1}. {LABEL[k]}{scores[k] ? ` · ${fmt(scores[k].score)}` : ""}
          </span>
        ))}
      </div>
      <div className="mt-6">
        <PracticeRunner key={skill} exam={exam} skill={skill} auto examMode mockId={mockId} onComplete={(r) => { setScores((s) => ({ ...s, [skill]: r })); setSectionDone(true); }} />
      </div>
      {skill === "speaking" && !sectionDone && (
        <button data-testid="mock-skip-speaking-btn" onClick={() => { setScores((s) => ({ ...s, speaking: { skill: "speaking", score: null, detail: "skipped" } })); setStep(step + 1); }}
          className="mt-6 rounded-full border border-border bg-white px-5 py-2.5 text-sm font-semibold">
          No microphone? Skip speaking and see my result
        </button>
      )}
      {sectionDone && (
        <div className="sticky bottom-24 z-20 mt-6 flex justify-end xl:bottom-6">
          <button data-testid="mock-next-btn" onClick={() => { setSectionDone(false); setStep(step + 1); window.scrollTo(0, 0); }} className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground shadow-lg">
            {step === ORDER.length - 1 ? <><Trophy size={17} /> See my result</> : <>Next section: {LABEL[ORDER[step + 1]]} <ArrowRight size={17} /></>}
          </button>
        </div>
      )}
    </div>
  );
};
