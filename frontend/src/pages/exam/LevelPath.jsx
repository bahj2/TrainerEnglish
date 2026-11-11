import { Link } from "react-router-dom";
import { Check, Lock } from "lucide-react";

export const LevelPath = ({ o }) => (
  <section data-testid="exam-levels" className="rounded-3xl border border-border bg-white p-6 sm:p-8">
    <h2 className="font-serif text-2xl font-medium">Your level path</h2>
    <p lang="km" className="mt-1 font-khmer text-sm text-muted-foreground">បំពេញបេសកកម្មទាំងអស់ ដើម្បីឡើងកម្រិតបន្ទាប់។</p>
    <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {o.levels.map((l, i) => {
        const locked = i > o.current_level;
        const now = i === o.current_level;
        return (
          <div key={l.name} data-testid={`exam-level-${i}`} className={`rounded-2xl border p-5 ${now ? "border-primary bg-accent" : l.done ? "border-emerald-200 bg-emerald-50/50" : "border-border"} ${locked ? "opacity-60" : ""}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-muted-foreground">Level {i + 1}</span>
              {l.done ? <Check size={16} className="text-emerald-700" /> : locked ? <Lock size={14} className="text-muted-foreground" /> : <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">NOW</span>}
            </div>
            <p className="mt-2 font-serif text-xl font-medium">{l.name}</p>
            <p className="text-sm text-muted-foreground">≈ {o.name} {o.exam === "ielts" ? Number(l.score).toFixed(1) : l.score}</p>
            <ul className="mt-4 space-y-2.5">
              {l.missions.map((m) => (
                <li key={m.id} data-testid={`exam-level-${i}-mission-${m.id}`}>
                  <Link to={m.link} className="block">
                    <div className="flex items-center justify-between text-xs">
                      <span className={m.done ? "text-emerald-800" : ""}>{m.done && "✓ "}{m.label}</span>
                      <span className="font-mono text-muted-foreground">{m.target_label ? `${m.current_label} / ${m.target_label}` : `${Math.min(m.current, m.target)}/${m.target}`}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className={`h-full ${m.done ? "bg-emerald-600" : "bg-primary"}`} style={{ width: `${Math.min(100, (100 * m.current) / m.target)}%` }} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  </section>
);
