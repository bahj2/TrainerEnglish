import { useEffect, useState } from "react";
import { Check, X, Lightbulb, MapPin } from "lucide-react";
import { isCorrect } from "@/lib/practice";
import { Bi } from "./Techniques";

const Question = ({ q, value, onChange, checked, onLocate, examMode }) => {
  const [hint, setHint] = useState(false);
  const ok = checked && isCorrect(q, value);
  return (
    <li data-testid={`q-${q.id}`} className={`rounded-2xl border p-4 ${checked ? (ok ? "border-emerald-300 bg-emerald-50/40" : "border-red-300 bg-red-50/40") : "border-border bg-white"}`}>
      <div className="flex items-start gap-3">
        <span className="font-mono text-sm text-muted-foreground">{q.id}.</span>
        <p className="flex-1 font-medium leading-relaxed">{q.prompt}</p>
        {checked && (ok ? <Check className="text-emerald-700" size={18} /> : <X className="text-red-600" size={18} />)}
      </div>
      {q.type === "gap" ? (
        <input data-testid={`q-${q.id}-input`} value={value || ""} disabled={checked} onChange={(e) => onChange(e.target.value)} placeholder="Your answer"
          className="ml-7 mt-3 h-10 w-[calc(100%-1.75rem)] max-w-xs rounded-xl border border-border bg-white px-3 outline-none focus:border-primary" />
      ) : (
        <div className="ml-7 mt-3 grid gap-2">
          {q.options.map((o, i) => (
            <button key={i} data-testid={`q-${q.id}-opt-${i}`} disabled={checked} onClick={() => onChange(o)}
              className={`rounded-xl border px-3 py-2 text-left text-sm transition-colors ${value === o ? "border-foreground bg-foreground text-background" : "border-border bg-white hover:border-stone-400"}`}>
              {q.type === "mcq" && <span className="mr-2 font-mono">{"ABCD"[i]}</span>}{o}
            </button>
          ))}
        </div>
      )}
      <div className="ml-7 mt-3 flex flex-wrap gap-3">
        {!checked && !examMode && q.how_to_en && (
          <button data-testid={`q-${q.id}-hint-btn`} onClick={() => setHint(!hint)} className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
            <Lightbulb size={13} /> {hint ? "Hide hint" : "How to answer this"}
          </button>
        )}
        {checked && (
          <button data-testid={`q-${q.id}-locate-btn`} onClick={() => onLocate(q.evidence)} className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
            <MapPin size={13} /> Show where the answer is
          </button>
        )}
      </div>
      {hint && !checked && <Bi className="ml-7 mt-2 rounded-xl bg-accent p-3" en={q.how_to_en} km={q.how_to_km} />}
      {checked && (
        <div className="ml-7 mt-3 space-y-2 rounded-xl bg-white p-3">
          <p className="text-sm">Correct answer: <b data-testid={`q-${q.id}-answer`}>{q.answer}</b>{!ok && value ? <span className="text-red-600"> · you: {value}</span> : ""}</p>
          <Bi en={q.explanation_en} km={q.explanation_km} />
          {q.how_to_en && <Bi className="border-t border-border pt-2" en={`Technique: ${q.how_to_en}`} km={q.how_to_km} />}
        </div>
      )}
    </li>
  );
};

export const Questions = ({ questions, onSubmit, onLocate, examMode = false, deadline = null }) => {
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);
  const score = questions.filter((q) => isCorrect(q, answers[q.id])).length;
  const submit = () => { if (checked) return; setChecked(true); onSubmit(score, questions.length, answers); };
  const [left, setLeft] = useState(deadline ? Math.round((deadline - Date.now()) / 1000) : null);
  useEffect(() => {
    if (!deadline || checked) return;
    const t = setInterval(() => setLeft(Math.max(0, Math.round((deadline - Date.now()) / 1000))), 1000);
    return () => clearInterval(t);
  }, [deadline, checked]);
  useEffect(() => { if (left === 0 && !checked) submit(); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div>
      {examMode && !checked && (
        <div data-testid="exam-navigator" className="sticky top-16 z-10 mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-white/95 p-3 backdrop-blur">
          {left !== null && <span data-testid="exam-countdown" className={`mr-2 rounded-full px-3 py-1 font-mono text-sm font-semibold ${left < 120 ? "bg-red-600 text-white" : "bg-foreground text-background"}`}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>}
          {questions.map((q) => (
            <a key={q.id} href={`#q-${q.id}`} onClick={(e) => { e.preventDefault(); document.querySelector(`[data-testid="q-${q.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
              className={`flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs ${answers[q.id] ? "bg-primary text-primary-foreground" : "border border-border"}`}>{q.id}</a>
          ))}
        </div>
      )}
      <ol className="space-y-3">
        {questions.map((q) => (
          <Question key={q.id} q={q} examMode={examMode} value={answers[q.id]} checked={checked} onLocate={onLocate} onChange={(v) => setAnswers({ ...answers, [q.id]: v })} />
        ))}
      </ol>
      {!checked ? (
        <button data-testid="practice-submit-btn" onClick={submit} className="mt-5 rounded-full bg-primary px-7 py-3 font-semibold text-primary-foreground hover:bg-[#A84C2A]">
          Check answers ({Object.keys(answers).length}/{questions.length})
        </button>
      ) : (
        <p data-testid="practice-score" className="mt-5 font-serif text-3xl">{score} / {questions.length} correct</p>
      )}
    </div>
  );
};
