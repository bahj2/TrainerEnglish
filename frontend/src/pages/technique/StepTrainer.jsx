import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, X, ArrowRight, RotateCcw, Trophy } from "lucide-react";
import { PlayButton } from "@/components/PlayButton";
import { Bi } from "../practice/Techniques";

const StepCard = ({ step, idx, total, onDone }) => {
  const [wrong, setWrong] = useState([]);
  const [right, setRight] = useState(false);
  const ref = useRef(null);
  useEffect(() => { if (idx > 0) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [idx]);
  const pick = (o) => (o === step.answer ? setRight(true) : setWrong((w) => [...w, o]));
  return (
    <div ref={ref} data-testid={`trainer-step-${idx}`} className="rise rounded-2xl border border-border bg-white p-5">
      <p className="eyebrow">Step {idx + 1} of {total}</p>
      <Bi className="mt-2" en={step.instruction_en.replace(/^step\s*\d+\s*[:.\-–]\s*/i, "")} km={step.instruction_km} />
      <div className="mt-4 grid gap-2">
        {step.options.map((o, i) => {
          const isWrong = wrong.includes(o);
          const isRight = right && o === step.answer;
          return (
            <button key={i} data-testid={`trainer-opt-${i}`} disabled={right || isWrong} onClick={() => pick(o)}
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${isRight ? "border-emerald-600 bg-emerald-50" : isWrong ? "border-red-300 bg-red-50 text-red-700" : "border-border hover:border-stone-400"}`}>
              {o}{isRight && <Check size={16} className="shrink-0 text-emerald-700" />}{isWrong && <X size={16} className="shrink-0" />}
            </button>
          );
        })}
      </div>
      {(right || wrong.length > 0) && (
        <div data-testid="trainer-why" className={`mt-4 rounded-xl p-3 ${right ? "bg-emerald-50" : "bg-red-50"}`}>
          <p className="text-xs font-bold uppercase tracking-wider">{right ? "Correct" : "Not quite — try again"}</p>
          {right && <Bi className="mt-1" en={step.why_en} km={step.why_km} />}
        </div>
      )}
      {right && (
        <button data-testid="trainer-next-btn" onClick={() => onDone(wrong.length === 0)} className="mt-4 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background">
          Next <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
};

export const StepTrainer = ({ drill, exam, onAgain }) => {
  const [qi, setQi] = useState(0);
  const [si, setSi] = useState(0);
  const [first, setFirst] = useState(0);
  const [count, setCount] = useState(0);
  const qs = drill.questions;
  const finished = qi >= qs.length;
  const listening = drill.skill === "listening";
  const accent = exam === "ielts" ? "uk" : "us";

  const next = (firstTry) => {
    setFirst((f) => f + (firstTry ? 1 : 0));
    setCount((c) => c + 1);
    if (si + 1 < qs[qi].steps.length) setSi(si + 1);
    else { setQi(qi + 1); setSi(0); }
  };

  return (
    <div data-testid="step-trainer" className="grid gap-6 lg:grid-cols-2">
      <article className="h-fit rounded-2xl border border-border bg-white p-6 lg:sticky lg:top-20">
        <h3 className="font-serif text-2xl font-medium">{drill.title}</h3>
        {listening && <div className="mt-4 flex items-center gap-3"><PlayButton text={drill.text} accent={accent} testId="trainer-play-btn" /><span className="text-sm text-muted-foreground">Play the recording</span></div>}
        <p data-testid="trainer-text" className={`mt-4 whitespace-pre-line font-serif text-lg leading-relaxed ${listening && !finished ? "select-none blur-sm" : ""}`}>{drill.text}</p>
        {listening && !finished && <p className="mt-2 text-xs text-muted-foreground">The text is shown after you finish — listen first.</p>}
      </article>
      <div className="space-y-4">
        {!finished ? (
          <>
            <div className="rounded-2xl bg-muted p-4">
              <p className="eyebrow">Question {qi + 1} of {qs.length}</p>
              <p data-testid="trainer-question" className="mt-2 font-medium leading-relaxed">{qs[qi].prompt}</p>
            </div>
            <StepCard key={`${qi}-${si}`} step={qs[qi].steps[si]} idx={si} total={qs[qi].steps.length} onDone={next} />
          </>
        ) : (
          <div data-testid="trainer-summary" className="rise rounded-2xl bg-foreground p-6 text-background">
            <Trophy className="text-primary" />
            <p className="mt-3 font-serif text-4xl">{first} / {count}</p>
            <p className="text-sm text-stone-300">steps right on the first try</p>
            <p lang="km" className="mt-3 font-khmer text-sm text-stone-300">ហាត់ម្តងទៀតរហូតដល់ត្រូវគ្រប់ជំហាន បន្ទាប់មកសាកល្បងក្នុង Real exam mode។</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button data-testid="trainer-again-btn" onClick={onAgain} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold"><RotateCcw size={15} /> Train again</button>
              <Link to={`/practice?skill=${drill.skill}&mode=exam`} data-testid="trainer-exam-link" className="rounded-full border border-stone-600 px-5 py-2.5 text-sm font-semibold">Try it in real exam mode</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
