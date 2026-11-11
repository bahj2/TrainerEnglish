import { Lightbulb } from "lucide-react";

export const Bi = ({ en, km, className = "" }) => (
  <div className={className}>
    <p className="text-sm leading-relaxed">{en}</p>
    {km && <p lang="km" className="mt-0.5 font-khmer text-sm leading-loose text-stone-600">{km}</p>}
  </div>
);

export const Techniques = ({ items, title = "Expert technique for this set" }) => (
  <section data-testid="practice-techniques" className="rounded-2xl border border-primary/25 bg-accent p-5">
    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary"><Lightbulb size={15} /> {title}</p>
    <ol className="mt-3 space-y-3">
      {(items || []).map((t, i) => (
        <li key={i} className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-xs text-primary-foreground">{i + 1}</span>
          <Bi en={t.en} km={t.km} />
        </li>
      ))}
    </ol>
  </section>
);
