import { Link } from "react-router-dom";
import { ArrowRight, Target } from "lucide-react";

const fmt = (exam, v) => (v === null || v === undefined ? "—" : exam === "ielts" ? Number(v).toFixed(1) : v);

export const Estimates = ({ o }) => {
  const cells = [
    ["overall", "Overall"],
    ["listening", "Listening"],
    ["speaking", "Speaking"],
    ["vocabulary", "Vocabulary"],
    ["pronunciation", "Pronunciation"],
  ];
  return (
    <section className="rounded-3xl bg-foreground p-6 text-background sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">Estimated {o.name} score</p>
        <p className="inline-flex items-center gap-1.5 text-sm text-stone-300"><Target size={15} className="text-primary" /> Goal: <b data-testid="exam-goal-value" className="text-background">{fmt(o.exam, o.target)}</b></p>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-5">
        {cells.map(([k, l]) => (
          <div key={k}>
            <p data-testid={`exam-estimate-${k}`} className={`font-serif ${k === "overall" ? "text-6xl" : "text-4xl"}`}>{fmt(o.exam, o.estimates[k])}</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-stone-400">{l}</p>
          </div>
        ))}
      </div>
      <p className="mt-6 text-xs text-stone-400">Estimates come from your practice in this app, not an official score. “—” means not measured yet.</p>
      <p lang="km" className="font-khmer text-xs text-stone-400">ពិន្ទុនេះជាការប៉ាន់ស្មានពីការហាត់របស់អ្នក មិនមែនពិន្ទុផ្លូវការទេ។</p>
    </section>
  );
};

export const Focus = ({ o }) => (
  <section data-testid="exam-focus" className="rounded-3xl border border-border bg-white p-6 sm:p-8">
    <h2 className="font-serif text-2xl font-medium">Where to improve next</h2>
    <p lang="km" className="mt-1 font-khmer text-sm text-muted-foreground">កន្លែងដែលត្រូវកែលម្អ ដើម្បីឈានដល់គោលដៅ {o.name} {o.exam === "ielts" ? Number(o.target).toFixed(1) : o.target}</p>
    {o.focus.length === 0 && <p data-testid="exam-focus-done" className="mt-5 text-emerald-700">Every measured skill is at your goal level. Raise your goal or keep practising speaking tasks.</p>}
    <ol className="mt-5 space-y-3">
      {o.focus.map((f, i) => (
        <li key={f.skill} data-testid={`exam-focus-${f.skill}`} className="flex flex-col gap-3 rounded-2xl bg-muted p-4 sm:flex-row sm:items-center">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-sm text-primary-foreground">{i + 1}</span>
          <div className="flex-1">
            <p className="font-semibold">
              {f.name}{" "}
              <span className="font-normal text-muted-foreground">
                {f.measured ? `· now ${o.exam === "ielts" ? Number(f.now).toFixed(1) : f.now} → goal ${o.exam === "ielts" ? Number(o.target).toFixed(1) : o.target}${f.points_gap > 0 ? ` (need +${f.points_gap} ${o.exam === "ielts" ? "band" : "points"})` : ""}` : "· not measured yet"}
              </span>
            </p>
            <p className="mt-1 text-sm">{f.measured ? f.en : `Do a few ${f.name.toLowerCase()} activities so we can estimate this skill. ${f.en}`}</p>
            <p lang="km" className="mt-1 font-khmer text-sm leading-loose text-stone-600">{f.km}</p>
          </div>
          <Link to={f.link} data-testid={`exam-focus-go-${f.skill}`} className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background sm:self-center">
            Practise <ArrowRight size={14} />
          </Link>
        </li>
      ))}
    </ol>
  </section>
);
