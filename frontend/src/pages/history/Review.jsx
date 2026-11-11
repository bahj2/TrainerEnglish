import { Check, X } from "lucide-react";
import { isCorrect } from "@/lib/practice";
import { fmtScore } from "@/lib/history";
import { Bi } from "../practice/Techniques";
import { WritingFeedback } from "../practice/WritingSet";
import { ExamFeedback } from "../exam/ExamFeedback";
import { SKILLS } from "./ScoreChart";

const QuestionsReview = ({ questions, answers }) => (
  <ol className="space-y-3">
    {questions.map((q) => {
      const given = answers?.[q.id];
      const ok = isCorrect(q, given);
      return (
        <li key={q.id} data-testid={`review-q-${q.id}`} className={`rounded-2xl border p-4 ${ok ? "border-emerald-300 bg-emerald-50/40" : "border-red-300 bg-red-50/40"}`}>
          <div className="flex items-start gap-3">
            <span className="font-mono text-sm text-muted-foreground">{q.id}.</span>
            <p className="flex-1 font-medium">{q.prompt}</p>
            {ok ? <Check className="text-emerald-700" size={18} /> : <X className="text-red-600" size={18} />}
          </div>
          <div className="ml-7 mt-2 space-y-2 text-sm">
            <p>Your answer: <b className={ok ? "text-emerald-800" : "text-red-700"}>{given || "(no answer)"}</b> · Correct: <b>{/^[A-D]$/i.test(String(q.answer).trim()) && q.options?.length ? q.options["ABCD".indexOf(q.answer.trim().toUpperCase())] : q.answer}</b></p>
            {q.evidence && <blockquote className="border-l-4 border-amber-400 bg-amber-50 px-3 py-2 font-serif">“{q.evidence}”</blockquote>}
            <Bi en={q.explanation_en} km={q.explanation_km} />
            {q.how_to_en && <Bi className="border-t border-border pt-2" en={`Technique: ${q.how_to_en}`} km={q.how_to_km} />}
          </div>
        </li>
      );
    })}
  </ol>
);

const Text = ({ title, children }) => (
  <details className="rounded-2xl border border-border bg-white p-5">
    <summary data-testid="review-text-toggle" className="cursor-pointer text-sm font-semibold text-primary">{title}</summary>
    <div className="mt-3 space-y-3 font-serif text-lg leading-relaxed">{children}</div>
  </details>
);

const FullReview = ({ doc, sections, onOpen }) => (
  <div className="grid gap-3 sm:grid-cols-2">
    {(doc.review?.sections || []).map((s) => {
      const item = sections.find((x) => x.skill === s.skill);
      return (
        <button key={s.skill} data-testid={`review-section-${s.skill}`} disabled={!item} onClick={() => onOpen(item.id)}
          className="rounded-2xl border border-border bg-white p-5 text-left transition-colors hover:border-primary disabled:opacity-60">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{s.skill}</p>
          <p className="mt-1 font-serif text-4xl">{fmtScore(doc.exam, s.score)}</p>
          <p className="text-sm text-muted-foreground">{s.detail}{item ? " · open answers →" : ""}</p>
        </button>
      );
    })}
  </div>
);

export const Review = ({ doc, sections, onOpen }) => {
  const r = doc.review || {};
  const label = SKILLS.find((s) => s.key === doc.skill)?.label;
  return (
    <div data-testid="history-review" className="rise space-y-5">
      <div className="rounded-2xl bg-foreground p-6 text-background">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">{label} · {new Date(doc.created_at).toLocaleString()}</p>
        <p data-testid="review-score" className="mt-2 font-serif text-6xl">{fmtScore(doc.exam, doc.score)}</p>
        <p className="text-sm text-stone-300">{doc.title} · {doc.detail}</p>
      </div>
      {doc.skill === "full" && <FullReview doc={doc} sections={sections} onOpen={onOpen} />}
      {doc.skill === "reading" && <><Text title="Show the passage">{(r.passage || "").split(/\n\n+/).map((p, i) => <p key={i}>{p}</p>)}</Text><QuestionsReview questions={r.questions || []} answers={r.answers} /></>}
      {doc.skill === "listening" && (
        <>
          <Text title="Show the transcript">{(r.script || []).map((l, i) => <p key={i}><b className="mr-2 font-sans text-xs uppercase text-muted-foreground">{l.name}</b>{l.text}</p>)}</Text>
          <QuestionsReview questions={r.questions || []} answers={r.answers} />
        </>
      )}
      {doc.skill === "writing" && (
        <>
          <div className="rounded-2xl border border-border bg-white p-5">
            <p className="eyebrow">Task</p><p className="mt-2 whitespace-pre-line">{r.prompt}</p>
            <p className="eyebrow mt-5">Your answer</p><p data-testid="review-writing-answer" className="mt-2 whitespace-pre-line font-serif text-lg leading-relaxed">{r.answer}</p>
          </div>
          <WritingFeedback r={r.result} exam={doc.exam} />
        </>
      )}
      {doc.skill === "speaking" && (r.questions || []).map((q, i) => (
        <div key={i} data-testid={`review-speaking-${i}`} className="rounded-2xl border border-border bg-white p-5">
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{q.part}</span>
          <p className="mt-3 font-serif text-xl">{q.prompt}</p>
          {q.result && <><p className="mt-3 text-sm text-muted-foreground">You said: “{q.result.transcript}”</p><ExamFeedback r={q.result} exam={doc.exam} /></>}
        </div>
      ))}
    </div>
  );
};
