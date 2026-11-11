import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { api } from "@/lib/api";
import { PlayButton } from "@/components/PlayButton";
import { Recorder } from "@/components/Recorder";
import { OpenTask } from "./OpenTask";

export const SpeakingTasks = ({ exam, accent, onDone }) => {
  const [tasks, setTasks] = useState([]);
  const [open, setOpen] = useState(null);
  const load = () => api.get("/exam/tasks", { params: { exam } }).then(({ data }) => setTasks(data));
  useEffect(() => { load(); setOpen(null); }, [exam]); // eslint-disable-line react-hooks/exhaustive-deps

  const done = () => { load(); onDone(); };
  const fmt = (v) => (exam === "ielts" ? Number(v).toFixed(1) : v);

  return (
    <section id="speaking" data-testid="exam-speaking" className="rounded-3xl border border-border bg-white p-6 sm:p-8">
      <h2 className="font-serif text-2xl font-medium">Speaking practice</h2>
      <p className="mt-1 text-sm text-muted-foreground">Real exam-style tasks. An AI examiner scores you on the official criteria and tells you exactly what to change for more points.</p>
      <ul className="mt-6 space-y-3">
        {tasks.map((t) => (
          <li key={t.id} className={`rounded-2xl border ${open === t.id ? "border-foreground/30" : "border-border"}`}>
            <button data-testid={`exam-task-toggle-${t.id}`} onClick={() => setOpen(open === t.id ? null : t.id)} className="flex w-full items-center gap-4 p-4 text-left">
              <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{t.part}</span>
              <span className="line-clamp-1 flex-1 text-sm">{t.prompt}</span>
              {t.best !== null && t.best !== undefined && <span data-testid={`exam-task-best-${t.id}`} className="shrink-0 font-mono text-xs text-emerald-700">best {t.kind === "repeat" ? `${t.best}%` : fmt(t.best)}</span>}
              <ChevronDown size={16} className={`shrink-0 transition-transform ${open === t.id ? "rotate-180" : ""}`} />
            </button>
            {open === t.id && (
              <div className="border-t border-border p-4 sm:p-6">
                {t.kind === "open" ? (
                  <OpenTask task={t} exam={exam} accent={accent} onDone={done} />
                ) : (
                  <div>
                    <div className="mb-5 flex items-start gap-3">
                      <PlayButton text={t.prompt} accent={accent} size="sm" testId="exam-repeat-play-btn" />
                      <p className="pt-1 font-serif text-xl">{exam === "toefl" ? "Listen, then repeat exactly what you hear." : t.prompt}</p>
                    </div>
                    <Recorder target={t.prompt} testId="exam-repeat-record" onResult={(r) => api.post("/exam/repeat", { task_id: t.id, score: r.score }).then(done)} hint={exam === "toefl" ? "Listen once, then repeat the sentence." : "Read the sentence aloud clearly."} />
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};
