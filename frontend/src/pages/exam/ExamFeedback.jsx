const Bi = ({ en, km }) => (
  <>
    <p className="text-sm leading-relaxed">{en}</p>
    {km && <p lang="km" className="mt-0.5 font-khmer text-sm leading-loose text-stone-600">{km}</p>}
  </>
);

export const ExamFeedback = ({ r, exam }) => {
  const f = (v) => (exam === "ielts" && v !== undefined && v !== null ? Number(v).toFixed(1) : v);
  return (
    <div data-testid="exam-feedback" className="rise mt-6 space-y-5">
      <div className="flex flex-wrap items-end gap-6 rounded-2xl bg-foreground p-6 text-background">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">Estimated score</p>
          <p data-testid="exam-feedback-score" className="mt-2 font-serif text-6xl">{f(r.score)}</p>
        </div>
        <p className="pb-2 text-sm text-stone-300">{r.duration}s · {r.wpm ? `${r.wpm} words/min` : ""}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {r.criteria.map((c) => (
          <div key={c.name} className="rounded-2xl border border-border bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{c.name}</p>
              <span className="font-serif text-2xl text-primary">{f(c.score)}</span>
            </div>
            <div className="mt-2"><Bi en={c.comment_en} km={c.comment_km} /></div>
          </div>
        ))}
      </div>
      <div data-testid="exam-improvements" className="rounded-2xl border border-primary/30 bg-accent p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">To get more points / ដើម្បីបានពិន្ទុខ្ពស់ជាងនេះ</p>
        <ol className="mt-3 space-y-3">
          {r.improvements.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="shrink-0 rounded-full bg-primary px-2.5 py-0.5 font-mono text-xs text-primary-foreground">{s.points || `#${i + 1}`}</span>
              <div><Bi en={s.en} km={s.km} /></div>
            </li>
          ))}
        </ol>
      </div>
      <div className="rounded-2xl bg-muted p-5">
        <p className="eyebrow">What you did well</p>
        <ul className="mt-2 space-y-2">{r.strengths.map((s, i) => <li key={i}><Bi en={s.en} km={s.km} /></li>)}</ul>
      </div>
      <div className="rounded-2xl border border-border bg-white p-5">
        <p className="eyebrow">We heard</p>
        <p data-testid="exam-feedback-transcript" className="mt-2 font-serif text-lg italic text-stone-600">“{r.transcript}”</p>
        <p className="eyebrow mt-5">A stronger answer</p>
        <p data-testid="exam-better-answer" className="mt-2 font-serif text-lg leading-relaxed">{r.better_answer}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {r.useful_phrases.map((p) => <span key={p} className="rounded-full bg-accent px-3 py-1 text-sm text-accent-foreground">{p}</span>)}
        </div>
      </div>
    </div>
  );
};
