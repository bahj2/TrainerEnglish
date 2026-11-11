import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, X, RotateCcw, Gauge, Clapperboard } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { compareWords } from "@/lib/text";
import { PlayButton } from "@/components/PlayButton";
import { PracticeSettings, Segment } from "@/components/PracticeSettings";

const TypeItem = ({ item, accent, speed, onDone, idx }) => {
  const [typed, setTyped] = useState("");
  const [res, setRes] = useState(null);
  const check = () => setRes(compareWords(item.sentence, typed));
  return (
    <div>
      <div className="flex items-center gap-5">
        <PlayButton key={idx} text={item.sentence} accent={accent} speed={speed} size="lg" testId="listening-play-btn" />
        <p className="text-muted-foreground">Play the sentence, then type exactly what you hear.</p>
      </div>
      <textarea
        data-testid="listening-type-input"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        disabled={!!res}
        rows={2}
        placeholder="Type what you hear…"
        className="mt-6 w-full resize-none rounded-2xl border border-border bg-white p-4 font-serif text-xl outline-none focus:border-primary"
      />
      {res && (
        <div data-testid="listening-feedback" className="rise mt-4 rounded-2xl bg-muted p-5">
          <p className="eyebrow">{res.score >= 90 ? "Spot on" : `${res.score}% correct`}</p>
          <p className="mt-2 flex flex-wrap gap-1.5 font-serif text-xl">
            {res.words.map((w, i) => (
              <span key={i} className={w.ok ? "text-emerald-700" : "rounded bg-red-100 px-1 text-red-700"}>{w.word}</span>
            ))}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">{item.sentence}</p>
        </div>
      )}
      <div className="mt-6">
        {res ? (
          <button data-testid="listening-next-btn" onClick={() => onDone(res.score >= 90)} className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 font-semibold text-background">
            Next <ArrowRight size={17} />
          </button>
        ) : (
          <button data-testid="listening-drill-submit-btn" onClick={check} disabled={!typed.trim()} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-50">
            Check
          </button>
        )}
      </div>
    </div>
  );
};

const GapItem = ({ item, accent, speed, onDone, idx }) => {
  const [pick, setPick] = useState(null);
  const g = item.gap;
  const ok = pick === g.answer;
  return (
    <div>
      <div className="flex items-center gap-5">
        <PlayButton key={idx} text={item.sentence} accent={accent} speed={speed} size="lg" testId="listening-play-btn" />
        <p className="text-muted-foreground">Listen and choose the missing word.</p>
      </div>
      <p data-testid="gap-sentence" className="mt-8 font-serif text-2xl leading-relaxed sm:text-3xl">
        {g.before}{" "}
        <span className={`inline-block min-w-[7rem] border-b-2 px-1 text-center ${pick ? (ok ? "border-emerald-600 text-emerald-700" : "border-red-500 text-red-600") : "border-primary"}`}>
          {pick ? g.answer : "\u00A0"}
        </span>{" "}
        {g.after}
      </p>
      <div className="mt-8 grid grid-cols-2 gap-3">
        {g.options.map((o) => (
          <button
            key={o}
            data-testid={`gap-option-${o.toLowerCase()}`}
            disabled={!!pick}
            onClick={() => setPick(o)}
            className={`flex items-center justify-between rounded-2xl border p-4 text-left font-serif text-lg transition-colors ${
              pick && o === g.answer ? "border-emerald-600 bg-emerald-50" : pick === o ? "border-red-500 bg-red-50" : "border-border bg-white hover:border-stone-400"
            }`}
          >
            {o}
            {pick && o === g.answer && <Check size={18} className="text-emerald-700" />}
            {pick === o && o !== g.answer && <X size={18} className="text-red-600" />}
          </button>
        ))}
      </div>
      {pick && (
        <button data-testid="listening-next-btn" onClick={() => onDone(ok)} className="mt-6 inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 font-semibold text-background">
          Next <ArrowRight size={17} />
        </button>
      )}
    </div>
  );
};

export default function Listening() {
  const [mode, setMode] = useState("type");
  const [accent, setAccent] = useState("us");
  const [speed, setSpeed] = useState("normal");
  const [source, setSource] = useState("all");
  const [items, setItems] = useState(null);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const finished = items && idx >= items.length;

  const start = async () => {
    const { data } = await api.get("/drill/sentences", { params: { source, n: 10 } });
    if (data.fallback) toast("No saved words yet — using all words.");
    setItems(mode === "gap" ? data.items.filter((i) => i.gap) : data.items);
    setIdx(0);
    setCorrect(0);
  };

  const done = (ok) => {
    const c = correct + (ok ? 1 : 0);
    setCorrect(c);
    if (idx + 1 >= items.length) api.post("/progress", { kind: "listening", correct: c, total: items.length });
    setIdx(idx + 1);
  };

  const Item = mode === "gap" ? GapItem : TypeItem;

  return (
    <div data-testid="listening-page">
      <p className="eyebrow">Listening drill</p>
      <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">Train your ear.</h1>
      <p className="mt-4 max-w-xl text-stone-600">Hear advanced words in full, natural sentences. Ten sentences per round.</p>
      <Link to="/connected" data-testid="listening-connected-link" className="mt-6 flex max-w-2xl items-center gap-4 rounded-2xl border border-primary/30 bg-accent p-4 transition-colors hover:bg-[#fbe6dc]">
        <Gauge className="shrink-0 text-primary" />
        <span className="flex-1 text-sm"><b>Struggle with fast speech?</b> Train connected speech with a speed ladder up to 1.5x.</span>
        <ArrowRight size={17} className="text-primary" />
      </Link>
      <Link to="/scenes" data-testid="listening-scenes-link" className="mt-3 flex max-w-2xl items-center gap-4 rounded-2xl border border-border bg-white p-4 transition-colors hover:bg-muted">
        <Clapperboard className="shrink-0 text-primary" />
        <span className="flex-1 text-sm"><b>Long sentences?</b> Study real conversations line by line, with stress, reductions and back-chaining.</span>
        <ArrowRight size={17} className="text-primary" />
      </Link>

      {!items && (
        <div className="rise mt-10 space-y-6 rounded-3xl border border-border bg-white p-6 sm:p-8">
          <Segment testId="listening-mode" value={mode} onChange={setMode} options={[{ value: "type", label: "Type what you hear" }, { value: "gap", label: "Fill the gap" }]} />
          <PracticeSettings accent={accent} setAccent={setAccent} speed={speed} setSpeed={setSpeed} source={source} setSource={setSource} prefix="listening" />
          <button data-testid="listening-start-btn" onClick={start} className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground hover:bg-[#A84C2A]">
            Start round <ArrowRight size={18} />
          </button>
        </div>
      )}

      {items && !finished && (
        <div className="rise mt-10 rounded-3xl border border-border bg-white p-6 sm:p-10">
          <div className="mb-8 flex items-center justify-between">
            <p data-testid="listening-progress" className="eyebrow">Sentence {idx + 1} of {items.length}</p>
            <div className="h-1.5 w-40 overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${(idx / items.length) * 100}%` }} />
            </div>
          </div>
          <Item key={idx} idx={idx} item={items[idx]} accent={accent} speed={speed} onDone={done} />
        </div>
      )}

      {finished && (
        <div data-testid="listening-summary" className="rise mt-10 rounded-3xl bg-foreground p-10 text-background">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">Round complete</p>
          <p data-testid="listening-final-score" className="mt-4 font-serif text-7xl">{correct}<span className="text-3xl text-stone-400"> / {items.length}</span></p>
          <button data-testid="listening-restart-btn" onClick={() => setItems(null)} className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold">
            <RotateCcw size={17} /> New round
          </button>
        </div>
      )}
    </div>
  );
}
