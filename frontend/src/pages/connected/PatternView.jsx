import { useState } from "react";
import { ArrowLeft, Lock, RotateCcw, Trophy } from "lucide-react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { PlayButton } from "@/components/PlayButton";
import { Segment, ACCENTS } from "@/components/PracticeSettings";
import { LADDER } from "./LadderPlay";
import { LadderItem } from "./LadderItem";
import { LevelSteps } from "./PatternList";

const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);

const RuleCard = ({ p, accent }) => (
  <section className="rounded-3xl border border-border bg-white p-6 sm:p-8">
    <p className="eyebrow">The rule</p>
    <p className="mt-3 text-lg leading-relaxed">{p.rule_en}</p>
    <p data-testid="pattern-rule-km" lang="km" className="mt-4 rounded-2xl bg-accent p-4 font-khmer text-base leading-loose text-stone-800">{p.rule_km}</p>
    <div className="mt-6 flex flex-wrap items-center gap-6">
      <div className="flex items-center gap-3">
        <PlayButton text={p.example.written} accent={accent} speed="slow" size="sm" variant="outline" testId="pattern-example-slow-btn" />
        <span className="font-mono text-sm text-muted-foreground">{p.example.written} · 0.75x</span>
      </div>
      <div className="flex items-center gap-3">
        <PlayButton text={p.example.written} accent={accent} speed="xfast" size="sm" testId="pattern-example-fast-btn" />
        <span className="font-mono text-sm font-semibold">{p.example.sounds} · 1.5x</span>
      </div>
    </div>
  </section>
);

export const PatternView = ({ p, onBack, onProgress }) => {
  const [accent, setAccent] = useState("us");
  const openIdx = Math.min(p.level, LADDER.length - 1);
  const [speed, setSpeed] = useState(LADDER[openIdx].value);
  const [round, setRound] = useState(null);
  const [scores, setScores] = useState([]);
  const [result, setResult] = useState(null);
  const [roundSpeed, setRoundSpeed] = useState(speed);
  const active = round && !result;
  const speedIdx = LADDER.findIndex((l) => l.value === (active || result ? roundSpeed : speed));

  const start = () => { setRoundSpeed(speed); setRound(shuffle(p.sentences)); setScores([]); setResult(null); };

  const done = async (score) => {
    const all = [...scores, score];
    setScores(all);
    if (all.length < round.length) return;
    const avg = Math.round(all.reduce((a, b) => a + b, 0) / all.length);
    try {
      const { data } = await api.post(`/connected/${p.id}/round`, { speed: roundSpeed, score: avg });
      setResult({ avg, ...data });
      onProgress(p.id, data);
      if (data.unlocked) {
        const next = LADDER[Math.min(data.level, LADDER.length - 1)];
        if (data.level < LADDER.length) setSpeed(next.value);
      }
    } catch (e) {
      toast.error(errMsg(e, "Could not save your result"));
      setResult({ avg, level: p.level, unlocked: false });
    }
  };

  const speedOptions = LADDER.map((l, i) => ({ value: l.value, label: i > openIdx ? <span className="inline-flex items-center gap-1"><Lock size={11} />{l.label}</span> : l.label }));
  const pickSpeed = (v) => {
    if (active) return toast("Finish this round before changing speed.");
    if (LADDER.findIndex((l) => l.value === v) > openIdx) return toast("Score 90% at the previous speed to unlock this one.");
    setSpeed(v);
    setResult(null);
    setRound(null);
  };

  return (
    <div data-testid="pattern-view" className="space-y-6">
      <button data-testid="pattern-back-btn" onClick={onBack} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft size={16} /> All patterns
      </button>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 data-testid="pattern-title" className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">{p.title}</h1>
        <LevelSteps level={p.level} best={p.best} testId="pattern-view-levels" />
      </div>
      <RuleCard p={p} accent={accent} />

      <section className="rounded-3xl border border-border bg-white p-6 sm:p-10">
        <div className="flex flex-wrap items-center gap-3">
          <Segment testId="connected-accent" options={ACCENTS} value={accent} onChange={setAccent} />
          <Segment testId="connected-speed" options={speedOptions} value={active ? roundSpeed : speed} onChange={pickSpeed} />
        </div>

        {!round && (
          <div className="mt-8">
            <p className="text-stone-600">5 sentences. Each one climbs from 0.75x up to <b>{LADDER[speedIdx].label}</b>. Type what you hear. Score 90% or more to unlock the next speed.</p>
            <button data-testid="connected-start-btn" onClick={start} className="mt-6 rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground hover:bg-[#A84C2A]">
              Start at {LADDER[speedIdx].label}
            </button>
          </div>
        )}

        {round && !result && scores.length < round.length && (
          <div className="mt-8">
            <p data-testid="connected-progress" className="eyebrow mb-6">Sentence {scores.length + 1} of {round.length} · {LADDER[speedIdx].label}</p>
            <LadderItem key={scores.length} s={round[scores.length]} accent={accent} speed={speed} speedIdx={speedIdx} onDone={done} isLast={scores.length === round.length - 1} />
          </div>
        )}

        {result && (
          <div data-testid="connected-result" className="rise mt-8 rounded-3xl bg-foreground p-8 text-background">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">{LADDER[speedIdx].label} round</p>
            <p data-testid="connected-round-score" className="mt-3 font-serif text-6xl">{result.avg}%</p>
            <p data-testid="connected-unlock-msg" className="mt-3 flex items-center gap-2 text-stone-300">
              {result.unlocked ? <><Trophy size={18} className="text-primary" />{result.level >= LADDER.length ? "Pattern mastered! Your ear handles 1.5x." : `New speed unlocked: ${LADDER[result.level].label}`}</> : result.avg >= 90 ? "Great round." : "Reach 90% to unlock the next speed. Try again."}
            </p>
            <button data-testid="connected-again-btn" onClick={start} className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold">
              <RotateCcw size={16} /> {result.unlocked && result.level < LADDER.length ? `Start ${LADDER[result.level].label}` : `Practise again at ${LADDER.find((l) => l.value === speed).label}`}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
