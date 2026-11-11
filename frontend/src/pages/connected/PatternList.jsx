import { Lock, Check } from "lucide-react";
import { LADDER } from "./LadderPlay";

export const LevelSteps = ({ level, best = {}, testId }) => (
  <div data-testid={testId} className="flex items-center gap-1.5">
    {LADDER.map((l, i) => {
      const done = level > i;
      const open = level === i;
      return (
        <span
          key={l.value}
          title={best[l.value] !== undefined ? `Best ${best[l.value]}%` : undefined}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] ${
            done ? "bg-emerald-50 text-emerald-800" : open ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
          }`}
        >
          {done ? <Check size={11} /> : !open && <Lock size={10} />}
          {l.label}
        </span>
      );
    })}
  </div>
);

export const PatternList = ({ patterns, onOpen }) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {patterns.map((p, i) => (
      <button
        key={p.id}
        data-testid={`pattern-card-${p.id}`}
        onClick={() => onOpen(p.id)}
        className={`rise rise-${Math.min(i, 4)} group rounded-2xl border border-border bg-white p-6 text-left transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_10px_30px_-12px_rgba(28,25,23,0.18)]`}
      >
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
          {p.level >= LADDER.length && <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">Mastered</span>}
        </div>
        <h3 className="mt-3 font-serif text-2xl font-medium group-hover:text-primary">{p.title}</h3>
        <p className="mt-2 font-mono text-sm">
          <span className="text-muted-foreground">{p.example.written}</span>
          <span className="mx-2 text-primary">→</span>
          <span className="font-semibold">{p.example.sounds}</span>
        </p>
        <div className="mt-5">
          <LevelSteps level={p.level} best={p.best} testId={`pattern-levels-${p.id}`} />
        </div>
      </button>
    ))}
  </div>
);
