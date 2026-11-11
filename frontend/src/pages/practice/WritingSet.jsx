import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { runJob } from "@/lib/practice";
import { Techniques, Bi } from "./Techniques";
import { saveHistory } from "@/lib/history";

export const WritingFeedback = ({ r, exam }) => {
  const f = (v) => (exam === "ielts" ? Number(v).toFixed(1) : v);
  return (
    <div data-testid="writing-feedback" className="rise space-y-5">
      <div className="rounded-2xl bg-foreground p-6 text-background">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">Estimated writing score</p>
        <p data-testid="writing-score" className="mt-2 font-serif text-6xl">{f(r.score)}</p>
        <p className="text-sm text-stone-300">{r.words} words</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {r.criteria.map((c) => (
          <div key={c.name} className="rounded-2xl border border-border bg-white p-4">
            <div className="flex justify-between"><b>{c.name}</b><span className="font-serif text-2xl text-primary">{f(c.score)}</span></div>
            <Bi className="mt-2" en={c.comment_en} km={c.comment_km} />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-primary/30 bg-accent p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">To get more points / ដើម្បីបានពិន្ទុខ្ពស់ជាងនេះ</p>
        <ol className="mt-3 space-y-3">
          {r.improvements.map((s, i) => (
            <li key={i} className="flex gap-3"><span className="h-fit shrink-0 rounded-full bg-primary px-2.5 py-0.5 font-mono text-xs text-primary-foreground">{s.points || `#${i + 1}`}</span><Bi en={s.en} km={s.km} /></li>
          ))}
        </ol>
      </div>
      <div data-testid="writing-corrections" className="rounded-2xl border border-border bg-white p-5">
        <p className="eyebrow">Corrections from your answer</p>
        <ul className="mt-3 space-y-4">
          {r.corrections.map((c, i) => (
            <li key={i}>
              <p className="text-sm text-red-700 line-through decoration-red-300">{c.original}</p>
              <p className="text-sm font-semibold text-emerald-800">→ {c.better}</p>
              <Bi className="mt-1" en={c.why_en} km={c.why_km} />
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl bg-muted p-5">
        <p className="eyebrow">Model answer</p>
        <p data-testid="writing-model-answer" className="mt-2 whitespace-pre-line font-serif text-lg leading-relaxed">{r.model_answer}</p>
      </div>
    </div>
  );
};

export const WritingSet = ({ set, exam, onComplete, examMode, mockId }) => {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState(null);
  const [secs, setSecs] = useState(0);
  const started = useRef(Date.now());
  useEffect(() => { const t = setInterval(() => setSecs(Math.floor((Date.now() - started.current) / 1000)), 1000); return () => clearInterval(t); }, []);
  const words = (text.match(/[A-Za-z0-9']+/g) || []).length;
  const left = set.minutes * 60 - secs;
  useEffect(() => { if (examMode && left === 0 && !res && !busy && words >= 20) submit(); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    setBusy(true);
    try {
      const r = await runJob("/practice/writing/grade", { exam, prompt: set.prompt, answer: text, minutes_used: secs / 60 });
      setRes(r);
      if (examMode) saveHistory({ exam, skill: "writing", score: r.score, detail: `${r.words} words`, title: set.title, mock_id: mockId,
        review: { prompt: set.prompt, answer: text, minutes_used: Math.round(secs / 60), result: r } });
      onComplete?.({ skill: "writing", score: r.score, detail: `${r.words} words` });
    } catch (e) {
      toast.error(e.message || "Could not grade your writing");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="writing-set" className="space-y-6">
      {(!examMode || res) && <Techniques items={set.techniques} />}
      <div className="rounded-2xl border border-border bg-white p-6">
        <h3 className="font-serif text-2xl font-medium">{set.title}</h3>
        <p data-testid="writing-prompt" className="mt-3 whitespace-pre-line leading-relaxed">{set.prompt}</p>
        <p className="mt-3 text-sm text-muted-foreground">{set.minutes} minutes · at least {set.min_words} words</p>
        {!examMode && <details className="mt-4 rounded-xl bg-muted p-4">
          <summary data-testid="writing-plan-toggle" className="cursor-pointer text-sm font-semibold text-primary">Show a paragraph plan & useful language</summary>
          <ol className="mt-3 space-y-2">{(set.plan || []).map((p, i) => <li key={i}><Bi en={`${i + 1}. ${p.en}`} km={p.km} /></li>)}</ol>
          <div className="mt-3 flex flex-wrap gap-2">{(set.useful_language || []).map((u) => <span key={u} className="rounded-full bg-white px-3 py-1 text-sm">{u}</span>)}</div>
        </details>}
      </div>
      {!res && (
        <div>
          <div className="mb-2 flex justify-between font-mono text-sm">
            <span data-testid="writing-word-count" className={words >= set.min_words ? "text-emerald-700" : ""}>{words} words</span>
            <span data-testid="writing-timer" className={left < 0 ? "text-red-600" : "text-muted-foreground"}>{left < 0 ? "-" : ""}{Math.floor(Math.abs(left) / 60)}:{String(Math.abs(left) % 60).padStart(2, "0")}</span>
          </div>
          <textarea data-testid="writing-input" value={text} onChange={(e) => setText(e.target.value)} rows={14} placeholder="Write your answer here…"
            className="w-full rounded-2xl border border-border bg-white p-5 font-serif text-lg leading-relaxed outline-none focus:border-primary" />
          <button data-testid="writing-submit-btn" disabled={busy || words < 20} onClick={submit} className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 font-semibold text-primary-foreground disabled:opacity-50">
            {busy && <Loader2 size={16} className="animate-spin" />} {busy ? "The examiner is marking… (~40s)" : "Submit for marking"}
          </button>
        </div>
      )}
      {res && <WritingFeedback r={res} exam={exam} />}
    </div>
  );
};
