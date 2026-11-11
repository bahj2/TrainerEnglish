import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Segment, ACCENTS } from "@/components/PracticeSettings";
import { Estimates, Focus } from "./exam/Overview";
import { LevelPath } from "./exam/LevelPath";
import { SpeakingTasks } from "./exam/SpeakingTasks";

const EXAM_OPTS = [
  { value: "ielts", label: "IELTS" },
  { value: "toefl", label: "TOEFL" },
  { value: "duolingo", label: "Duolingo" },
];

export default function Exam() {
  const [exam, setExam] = useState(localStorage.getItem("exam") || "ielts");
  const [o, setO] = useState(null);
  const [accent, setAccent] = useState(exam === "ielts" ? "uk" : "us");

  const load = useCallback(
    () => api.get("/exam/overview", { params: { exam } }).then(({ data }) => setO(data)).catch(() => toast.error("Could not load exam data.")),
    [exam]
  );
  useEffect(() => { localStorage.setItem("exam", exam); setO(null); load(); }, [exam, load]);

  const setGoal = async (t) => {
    try {
      await api.put("/exam/goal", { exam, target: t });
      load();
    } catch {
      toast.error("Could not save your goal.");
    }
  };

  return (
    <div data-testid="exam-page" className="space-y-8">
      <div>
        <p className="eyebrow">Exam prep</p>
        <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">Aim for a higher score.</h1>
        <p lang="km" className="mt-3 max-w-2xl font-khmer text-sm leading-loose text-muted-foreground">ជ្រើសរើសប្រឡង និងពិន្ទុគោលដៅ។ កម្មវិធីនឹងប៉ាន់ស្មានពិន្ទុរបស់អ្នក ហើយប្រាប់ថាត្រូវកែលម្អកន្លែងណា ដើម្បីបានពិន្ទុខ្ពស់។</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Segment testId="exam-select" options={EXAM_OPTS} value={exam} onChange={(v) => { setExam(v); setAccent(v === "ielts" ? "uk" : "us"); }} />
          <Segment testId="exam-accent" options={ACCENTS} value={accent} onChange={setAccent} />
          <Link to="/practice" data-testid="exam-practice-link" className="rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background">Practice all 4 skills & mock tests →</Link>
        </div>
        {o && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">My goal:</span>
            {o.targets.map((t) => (
              <button key={t} data-testid={`exam-goal-${t}`} onClick={() => setGoal(t)} className={`rounded-full border px-3.5 py-1.5 font-mono text-sm ${o.target === t ? "border-primary bg-primary text-primary-foreground" : "border-border bg-white hover:border-stone-400"}`}>
                {exam === "ielts" ? t.toFixed(1) : t}
              </button>
            ))}
          </div>
        )}
      </div>
      {!o ? <p className="text-muted-foreground">Loading…</p> : (
        <>
          <Estimates o={o} />
          <Focus o={o} />
          <LevelPath o={o} />
        </>
      )}
      <SpeakingTasks exam={exam} accent={accent} onDone={load} />
    </div>
  );
}
