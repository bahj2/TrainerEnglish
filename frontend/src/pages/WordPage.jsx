import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Bookmark, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { PlayButton } from "@/components/PlayButton";
import { Recorder } from "@/components/Recorder";
import { PracticeSettings, Segment } from "@/components/PracticeSettings";
import { LevelPill } from "@/components/WordTile";

export const StressPattern = ({ w, className = "" }) => (
  <p className={`font-mono text-sm ${className}`}>
    {w.syllables.map((s, i) => (
      <span key={i}>
        {i > 0 && <span className="text-muted-foreground">·</span>}
        <span className={i === w.stress_index ? "font-semibold uppercase text-primary" : ""}>{s}</span>
      </span>
    ))}
  </p>
);

const Section = ({ title, children }) => (
  <section className="rounded-3xl border border-border bg-white p-6 sm:p-8">
    <h2 className="font-serif text-2xl font-medium">{title}</h2>
    <div className="mt-5">{children}</div>
  </section>
);

const Sentence = ({ text, accent, speed, testId }) => (
  <li className="flex items-start gap-4">
    <PlayButton text={text} accent={accent} speed={speed} size="sm" variant="outline" testId={testId} />
    <p className="pt-1 font-serif text-lg italic leading-relaxed text-stone-700">“{text}”</p>
  </li>
);

const Coach = ({ w, accent, speed }) => {
  const [coach, setCoach] = useState(w.coach);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const { data } = await api.post(`/words/${w.id}/coach`);
      setCoach(data);
    } catch (e) {
      toast.error(errMsg(e, "The AI coach is unavailable right now"));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="rounded-3xl border border-primary/25 bg-accent p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 font-serif text-2xl font-medium"><Sparkles size={20} className="text-primary" /> AI coach</h2>
        <button data-testid="coach-generate-btn" onClick={run} disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background disabled:opacity-60">
          {busy && <Loader2 size={15} className="animate-spin" />}
          {coach ? "Refresh hook & examples" : "Get memory hook & more examples"}
        </button>
      </div>
      {coach && (
        <div data-testid="coach-result" className="rise mt-6">
          <p className="eyebrow">Memory hook</p>
          <p data-testid="coach-hook" className="mt-2 text-lg leading-relaxed">{coach.hook}</p>
          <p className="eyebrow mt-6">More examples</p>
          <ul className="mt-3 space-y-4">
            {coach.examples.map((e, i) => <Sentence key={i} text={e} accent={accent} speed={speed} testId={`coach-example-play-${i}`} />)}
          </ul>
        </div>
      )}
    </section>
  );
};

export default function WordPage() {
  const { id } = useParams();
  const [w, setW] = useState(null);
  const [accent, setAccent] = useState("us");
  const [speed, setSpeed] = useState("normal");
  const [sayMode, setSayMode] = useState("word");

  useEffect(() => {
    setW(null);
    api.get(`/words/${id}`).then(({ data }) => setW(data));
  }, [id]);

  if (!w) return <div className="py-20 text-center text-muted-foreground">Loading…</div>;

  const toggleSave = async () => {
    if (w.saved) await api.delete(`/words/${w.id}/save`);
    else await api.post(`/words/${w.id}/save`);
    setW({ ...w, saved: !w.saved });
    toast.success(w.saved ? "Removed from My Words" : "Saved to My Words");
  };
  const target = sayMode === "word" ? w.word : w.examples[0];

  return (
    <div data-testid="word-page" className="space-y-6">
      <Link to="/library" data-testid="back-to-library-link" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft size={16} /> Library
      </Link>

      <header className="rise grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <div className="flex items-center gap-2">
            <LevelPill level={w.level} />
            <span className="text-sm italic text-muted-foreground">{w.pos}</span>
            <span className="text-sm text-muted-foreground">· {w.theme}</span>
          </div>
          <h1 data-testid="word-title" className="mt-4 font-serif text-5xl font-medium tracking-tight sm:text-6xl lg:text-7xl">{w.word}</h1>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 font-mono text-sm text-muted-foreground">
            <span data-testid="word-us-ipa">US {w.us}</span>
            <span data-testid="word-uk-ipa">UK {w.uk}</span>
          </div>
          <StressPattern w={w} className="mt-2" />
          <p data-testid="word-definition" className="mt-5 max-w-2xl text-lg leading-relaxed text-stone-700">{w.definition}</p>
        </div>
        <button
          data-testid="save-word-btn"
          onClick={toggleSave}
          className={`inline-flex items-center gap-2 self-start rounded-full px-6 py-3 font-semibold transition-colors lg:self-end ${w.saved ? "border border-primary bg-accent text-accent-foreground" : "bg-primary text-primary-foreground hover:bg-[#A84C2A]"}`}
        >
          <Bookmark size={18} className={w.saved ? "fill-current" : ""} />
          {w.saved ? "Saved to My Words" : "Save to My Words"}
        </button>
      </header>

      <Section title="Listen">
        <PracticeSettings accent={accent} setAccent={setAccent} speed={speed} setSpeed={setSpeed} prefix="word" />
        <div className="mt-6 flex items-center gap-5">
          <PlayButton text={w.word} accent={accent} speed={speed} size="lg" testId="play-word-btn" />
          <div>
            <p className="font-serif text-2xl">{w.word}</p>
            <p className="font-mono text-sm text-muted-foreground">{accent === "us" ? w.us : w.uk}</p>
          </div>
        </div>
        <ul className="mt-8 space-y-4">
          {w.examples.map((e, i) => <Sentence key={i} text={e} accent={accent} speed={speed} testId={`play-example-${i}`} />)}
        </ul>
      </Section>

      <Section title="Say it">
        <Segment testId="say-mode" value={sayMode} onChange={setSayMode} options={[{ value: "word", label: "The word" }, { value: "sentence", label: "Example sentence" }]} />
        <p className="mb-5 mt-5 font-serif text-xl italic">“{target}”</p>
        <Recorder key={target} target={target} testId="word-record" />
      </Section>

      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Synonyms">
          <div className="flex flex-wrap gap-2">
            {w.synonyms.map((s) => <span key={s} className="rounded-full bg-muted px-3.5 py-1.5 text-sm">{s}</span>)}
          </div>
        </Section>
        <Section title="Collocations">
          <div className="flex flex-wrap gap-2">
            {w.collocations.map((s) => <span key={s} className="rounded-full border border-border px-3.5 py-1.5 text-sm italic">{s}</span>)}
          </div>
        </Section>
      </div>

      <Coach w={w} accent={accent} speed={speed} />
    </div>
  );
}
