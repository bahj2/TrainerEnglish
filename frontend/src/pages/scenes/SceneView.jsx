import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Play, Square, Eye, EyeOff } from "lucide-react";
import { api } from "@/lib/api";
import { speak, stopAudio } from "@/lib/audio";
import { Segment, ACCENTS } from "@/components/PracticeSettings";
import { LADDER } from "../connected/LadderPlay";
import { LineStudy } from "./LineStudy";

const PlayScene = ({ lines, accent, speed, onLine }) => {
  const [on, setOn] = useState(false);
  const run = useRef(0);
  const toggle = async () => {
    if (on) { run.current++; stopAudio(); setOn(false); onLine(-1); return; }
    const id = ++run.current;
    setOn(true);
    for (let i = 0; i < lines.length; i++) {
      if (run.current !== id) return;
      onLine(i);
      await speak(lines[i].text, accent, speed, lines[i].speaker);
      await new Promise((r) => setTimeout(r, 350));
    }
    if (run.current === id) { setOn(false); onLine(-1); }
  };
  return (
    <button data-testid="scene-play-all-btn" onClick={toggle} className={`inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold ${on ? "bg-foreground text-background" : "bg-primary text-primary-foreground hover:bg-[#A84C2A]"}`}>
      {on ? <Square size={15} fill="currentColor" /> : <Play size={17} fill="currentColor" />} {on ? "Stop" : "Watch the scene"}
    </button>
  );
};

export const SceneView = ({ id, onBack }) => {
  const [s, setS] = useState(null);
  const [accent, setAccent] = useState("us");
  const [speed, setSpeed] = useState("normal");
  const [hide, setHide] = useState(false);
  const [playing, setPlaying] = useState(-1);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    api.get(`/scenes/${id}`).then(({ data }) => { setS(data); setAccent(data.accent); });
  }, [id]);

  if (!s) return <p className="py-20 text-center text-muted-foreground">Loading…</p>;

  return (
    <div data-testid="scene-view" className="space-y-6">
      <button data-testid="scene-back-btn" onClick={onBack} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft size={16} /> All scenes
      </button>
      <div>
        <h1 data-testid="scene-title" className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">{s.title}</h1>
        <p className="mt-2 text-stone-600">{s.setting}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Segment testId="scene-accent" options={ACCENTS} value={accent} onChange={setAccent} />
        <Segment testId="scene-speed" options={LADDER} value={speed} onChange={setSpeed} />
      </div>
      <section className="rounded-3xl border border-border bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Step 1 · Watch</p>
            <p lang="km" className="mt-1 font-khmer text-xs text-muted-foreground">ស្តាប់ឈុតទាំងមូលជាមុនសិន បន្ទាប់មកសិក្សាម្តងមួយឃ្លា។</p>
          </div>
          <div className="flex items-center gap-3">
            <button data-testid="scene-hide-text-btn" onClick={() => setHide(!hide)} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
              {hide ? <Eye size={15} /> : <EyeOff size={15} />} {hide ? "Show text" : "Hide text"}
            </button>
            <PlayScene lines={s.lines} accent={accent} speed={speed} onLine={setPlaying} />
          </div>
        </div>
        <p className="eyebrow mt-8">Step 2 · Study each line</p>
        <ol className="mt-4 space-y-3">
          {s.lines.map((l, i) => (
            <li key={i} data-testid={`scene-line-${i}`} className={`rounded-2xl border transition-colors ${playing === i ? "border-primary bg-accent" : open === i ? "border-foreground/30" : "border-border"}`}>
              <button data-testid={`scene-line-toggle-${i}`} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-start gap-4 p-4 text-left">
                <span className={`mt-1 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${l.speaker === "a" ? "bg-foreground text-background" : "bg-secondary text-foreground"}`}>{l.name}</span>
                <span className={`font-serif text-xl leading-relaxed transition-[filter] ${hide && open !== i ? "select-none blur-md" : ""}`}>{l.text}</span>
              </button>
              {open === i && (
                <div className="border-t border-border p-4 sm:p-6">
                  <LineStudy key={`${i}-${accent}`} text={l.text} accent={accent} speed={speed} speaker={l.speaker} testId="scene-line-study" />
                </div>
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};
