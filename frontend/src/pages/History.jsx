import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Trash2, TrendingUp, TrendingDown } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { fmtScore } from "@/lib/history";
import { Segment } from "@/components/PracticeSettings";
import { ScoreChart, SKILLS } from "./history/ScoreChart";
import { Review } from "./history/Review";

const EXAMS = [{ value: "ielts", label: "IELTS" }, { value: "toefl", label: "TOEFL" }, { value: "duolingo", label: "Duolingo" }];

const Trend = ({ items, exam }) => (
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
    {SKILLS.map((s) => {
      const v = items.filter((h) => h.skill === s.key && h.score !== null).map((h) => Number(h.score));
      const d = v.length > 1 ? v[v.length - 1] - v[0] : null;
      return (
        <div key={s.key} data-testid={`history-trend-${s.key}`} className="rounded-2xl border border-border bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: s.color }}>{s.label}</p>
          <p className="mt-1 font-serif text-3xl">{v.length ? fmtScore(exam, v[v.length - 1]) : "—"}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            {d === null ? `${v.length} test${v.length === 1 ? "" : "s"}` : <>{d >= 0 ? <TrendingUp size={13} className="text-emerald-700" /> : <TrendingDown size={13} className="text-red-600" />}{d >= 0 ? "+" : ""}{exam === "ielts" ? d.toFixed(1) : d} since first</>}
          </p>
        </div>
      );
    })}
  </div>
);

export default function History() {
  const [exam, setExam] = useState(localStorage.getItem("exam") || "ielts");
  const [items, setItems] = useState(null);
  const [doc, setDoc] = useState(null);

  const load = () => api.get("/history", { params: { exam } }).then(({ data }) => setItems(data)).catch(() => toast.error("Could not load your history."));
  useEffect(() => { setItems(null); setDoc(null); load(); }, [exam]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = (id) => api.get(`/history/${id}`).then(({ data }) => { setDoc(data); window.scrollTo(0, 0); }).catch(() => toast.error("Could not open this result."));
  const remove = async (id) => {
    if (!window.confirm("Delete this result from your history?")) return;
    await api.delete(`/history/${id}`).catch(() => toast.error("Could not delete."));
    load();
  };
  const pick = (v) => { setExam(v); localStorage.setItem("exam", v); };

  return (
    <div data-testid="history-page" className="space-y-8">
      <div>
        <p className="eyebrow">Mock test history</p>
        <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">Watch your score climb.</h1>
        <p className="mt-4 max-w-2xl text-stone-600">Every Real exam mode result and full mock test is saved here with your answers, so you can see your progress and review your mistakes.</p>
        <p lang="km" className="mt-2 max-w-2xl font-khmer text-sm leading-loose text-muted-foreground">រាល់លទ្ធផល Real exam mode ត្រូវបានរក្សាទុកនៅទីនេះ ជាមួយចម្លើយរបស់អ្នក ដើម្បីមើលការរីកចម្រើន និងពិនិត្យកំហុសឡើងវិញ។</p>
        <div className="mt-6"><Segment testId="history-exam" options={EXAMS} value={exam} onChange={pick} /></div>
      </div>
      {doc ? (
        <div>
          <button data-testid="history-back-btn" onClick={() => setDoc(null)} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft size={15} /> Back to history</button>
          <Review doc={doc} sections={(items || []).filter((h) => doc.mock_id && h.mock_id === doc.mock_id && h.skill !== "full")} onOpen={open} />
        </div>
      ) : items === null ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : !items.length ? (
        <div data-testid="history-empty" className="rounded-3xl border border-dashed border-border bg-white p-10 text-center">
          <p className="font-serif text-2xl">No results yet</p>
          <p lang="km" className="mt-2 font-khmer text-sm text-muted-foreground">សូមធ្វើតេស្តក្នុង Real exam mode ឬ Full mock test ជាមុនសិន។</p>
          <Link to="/practice?mode=exam" data-testid="history-start-link" className="mt-5 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">Take a test in Real exam mode</Link>
        </div>
      ) : (
        <>
          <Trend items={items} exam={exam} />
          <section className="rounded-3xl border border-border bg-white p-6"><ScoreChart items={items} exam={exam} /></section>
          <ul data-testid="history-list" className="divide-y divide-border rounded-3xl border border-border bg-white">
            {[...items].reverse().map((h) => (
              <li key={h.id} className="flex items-center gap-4 p-4">
                <button data-testid={`history-item-${h.id}`} onClick={() => open(h.id)} className="flex flex-1 items-center gap-4 text-left">
                  <span className="w-16 font-serif text-3xl">{fmtScore(exam, h.score)}</span>
                  <span className="flex-1">
                    <span className="block font-semibold">{SKILLS.find((s) => s.key === h.skill)?.label} · <span className="font-normal text-muted-foreground">{h.detail}</span></span>
                    <span className="block text-sm text-muted-foreground">{h.title} · {new Date(h.created_at).toLocaleString()}</span>
                  </span>
                  <span className="text-sm font-semibold text-primary">Review →</span>
                </button>
                <button data-testid={`history-delete-${h.id}`} onClick={() => remove(h.id)} className="text-muted-foreground hover:text-red-600" aria-label="Delete"><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
