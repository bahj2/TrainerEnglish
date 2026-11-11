import { useEffect, useState } from "react";
import { Loader2, Footprints, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { runJob } from "@/lib/practice";
import { Segment } from "@/components/PracticeSettings";
import { Bi } from "./practice/Techniques";
import { StepTrainer } from "./technique/StepTrainer";

const EXAMS = [{ value: "ielts", label: "IELTS" }, { value: "toefl", label: "TOEFL" }, { value: "duolingo", label: "Duolingo" }];

const TypeView = ({ t, exam, onBack }) => {
  const [drill, setDrill] = useState(null);
  const [busy, setBusy] = useState(false);
  const train = async () => {
    setBusy(true);
    setDrill(null);
    try {
      setDrill(await runJob("/technique/drill", { exam, type_id: t.id }));
    } catch (e) {
      toast.error(e.message || "Could not create the drill");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div data-testid="technique-type-view" className="space-y-6">
      <button data-testid="technique-back-btn" onClick={onBack} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft size={16} /> All question types</button>
      <h1 data-testid="technique-type-title" className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">{t.name}</h1>
      <section className="rounded-3xl border border-primary/25 bg-accent p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">1 · Learn the steps / រៀនជំហាន</p>
        <ol className="mt-4 space-y-4">
          {t.steps.map((s, i) => (
            <li key={i} data-testid={`technique-step-${i}`} className="flex gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-sm text-primary-foreground">{i + 1}</span>
              <Bi en={s.en} km={s.km} />
            </li>
          ))}
        </ol>
      </section>
      <section className="rounded-3xl border border-border bg-white p-6 sm:p-8">
        <p className="eyebrow">2 · Train each step / ហាត់ម្តងមួយជំហាន</p>
        <p className="mt-2 text-sm text-muted-foreground">You get a short exam item. For every question you do each step in order, with instant feedback, before giving the final answer.</p>
        <button data-testid="technique-train-btn" onClick={train} disabled={busy} className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Footprints size={16} />} {busy ? "Preparing your drill… (~40s)" : drill ? "New drill" : "Train step by step"}
        </button>
        {drill && <div className="mt-6"><StepTrainer key={drill.title} drill={drill} exam={exam} onAgain={train} /></div>}
      </section>
    </div>
  );
};

export default function Technique() {
  const [exam, setExam] = useState(localStorage.getItem("exam") || "ielts");
  const [types, setTypes] = useState([]);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    api.get("/technique/types", { params: { exam } }).then(({ data }) => setTypes(data)).catch(() => toast.error("Could not load techniques."));
  }, [exam]);

  if (open) return <TypeView t={open} exam={exam} onBack={() => setOpen(null)} />;
  return (
    <div data-testid="technique-page" className="space-y-8">
      <div>
        <p className="eyebrow">Technique training</p>
        <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">Learn the steps. Then train them.</h1>
        <p lang="km" className="mt-3 max-w-2xl font-khmer text-sm leading-loose text-muted-foreground">សម្រាប់អ្នកចាប់ផ្តើម៖ ជ្រើសរើសប្រភេទសំណួរ រៀនជំហាននីមួយៗ ហើយហាត់ធ្វើម្តងមួយជំហាន រហូតដល់ធ្វើបានត្រឹមត្រូវ។</p>
        <div className="mt-6"><Segment testId="technique-exam" options={EXAMS} value={exam} onChange={(v) => { setExam(v); localStorage.setItem("exam", v); }} /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {types.map((t) => (
          <button key={t.id} data-testid={`technique-card-${t.id}`} onClick={() => setOpen(t)} className="group rounded-2xl border border-border bg-white p-6 text-left transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_10px_30px_-12px_rgba(28,25,23,0.18)]">
            <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold capitalize">{t.skill}</span>
            <h3 className="mt-4 font-serif text-2xl font-medium group-hover:text-primary">{t.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t.steps.length} steps</p>
          </button>
        ))}
      </div>
    </div>
  );
}
