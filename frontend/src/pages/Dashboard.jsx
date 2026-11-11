import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Flame, Bookmark, Ear, Mic, Headphones, AudioLines, Gauge, Clapperboard, NotebookPen, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { WordTile } from "@/components/WordTile";

const Stat = ({ icon: Icon, label, value, testId }) => (
  <div className="rounded-2xl border border-border bg-white p-5">
    <Icon size={18} className="text-primary" />
    <p data-testid={testId} className="mt-4 font-serif text-4xl font-medium">{value}</p>
    <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
  </div>
);

const Shortcut = ({ to, icon: Icon, title, text, testId }) => (
  <Link to={to} data-testid={testId} className="group flex items-start gap-4 rounded-2xl border border-border bg-white p-6 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_10px_30px_-12px_rgba(28,25,23,0.18)]">
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-primary"><Icon size={20} /></span>
    <div className="flex-1">
      <p className="font-serif text-xl font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
    </div>
    <ArrowRight size={18} className="mt-1 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
  </Link>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);

  useEffect(() => {
    api.get("/dashboard").then(({ data }) => setD(data));
  }, []);

  const toggle = async (w) => {
    if (w.saved) return;
    await api.post(`/words/${w.id}/save`);
    toast.success(`Saved “${w.word}” to My Words`);
    setD((p) => ({ ...p, saved: p.saved + 1, due: p.due + 1, suggestions: p.suggestions.map((s) => (s.id === w.id ? { ...s, saved: true } : s)) }));
  };

  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const pct = (v) => (v === null || v === undefined ? "—" : `${v}%`);

  return (
    <div data-testid="dashboard-page">
      <p className="eyebrow rise">{today}</p>
      <h1 className="rise rise-1 mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">
        Good to see you{user?.name ? `, ${user.name.split(" ")[0]}` : ""}.
      </h1>

      <div className="rise rise-2 mt-10 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="relative overflow-hidden rounded-3xl bg-foreground p-8 text-background">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">Review</p>
          <p className="mt-4 font-serif text-6xl font-medium" data-testid="dashboard-due-count">{d?.due ?? "·"}</p>
          <p className="mt-1 text-stone-300">{d?.due === 1 ? "word is" : "words are"} due for review today</p>
          {d && d.due > 0 ? (
            <Link to="/review" data-testid="start-review-btn" className="mt-7 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground transition-colors hover:bg-[#A84C2A]">
              Start review <ArrowRight size={18} />
            </Link>
          ) : (
            <p className="mt-7 text-sm text-stone-400">Save words from the library to build your review deck.</p>
          )}
          <div className="absolute -bottom-16 -right-10 h-48 w-48 rounded-full border-[28px] border-primary/30" aria-hidden />
        </div>
        <div className="grid gap-4">
          <Shortcut to="/listening" icon={Headphones} title="Listening drill" text="Type what you hear, or fill the gap." testId="shortcut-listening" />
          <Shortcut to="/accent" icon={AudioLines} title="Accent Lab" text="Shadowing, sound pairs and word stress." testId="shortcut-accent" />
          <Shortcut to="/connected" icon={Gauge} title="Fast speech" text={d ? `${d.connected_mastered} of ${d.connected_total} patterns mastered · up to 1.5x` : "Connected speech up to 1.5x"} testId="shortcut-connected" />
          <Shortcut to="/exam" icon={GraduationCap} title="Exam prep" text="IELTS, TOEFL & Duolingo: estimated score and what to improve" testId="shortcut-exam" />
          <Shortcut to="/notebook" icon={NotebookPen} title="Movie notebook" text={d ? `${d.notebook_count} phrases saved from what you watch` : "Learn phrases from films and videos"} testId="shortcut-notebook" />
          <Shortcut to="/scenes" icon={Clapperboard} title="Scene study" text="Break down real conversations line by line, like a movie lesson." testId="shortcut-scenes" />
        </div> mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Flame} label="Day streak" value={d?.streak ?? "·"} testId="stat-streak" />
        <Stat icon={Bookmark} label="Words saved" value={d?.saved ?? "·"} testId="stat-saved" />
        <Stat icon={Ear} label="Listening" value={d ? pct(d.listening) : "·"} testId="stat-listening" />
        <Stat icon={Mic} label="Pronunciation" value={d ? pct(d.pronunciation) : "·"} testId="stat-pronunciation" />
      </div>

      <section className="rise rise-4 mt-14">
        <div className="flex items-end justify-between">
          <h2 className="font-serif text-2xl font-medium sm:text-3xl">Words to discover</h2>
          <Link to="/library" data-testid="dashboard-library-link" className="text-sm font-semibold text-primary hover:underline">Browse library</Link>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {d?.suggestions.map((w) => <WordTile key={w.id} w={w} onToggle={toggle} />)}
        </div>
      </section>
    </div>
  );
}
