import { useEffect, useState } from "react";
import { Clapperboard } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Segment, ACCENTS } from "@/components/PracticeSettings";
import { LADDER } from "./connected/LadderPlay";
import { SceneView } from "./scenes/SceneView";
import { LineStudy } from "./scenes/LineStudy";

const OwnLine = () => {
  const [draft, setDraft] = useState("");
  const [text, setText] = useState(null);
  const [accent, setAccent] = useState("us");
  const [speed, setSpeed] = useState("normal");
  return (
    <section className="rounded-3xl border border-border bg-white p-6 sm:p-8">
      <h2 className="font-serif text-2xl font-medium">Study your own line</h2>
      <p className="mt-1 text-sm text-muted-foreground">Paste a sentence from a video, film or podcast — even a long one — and get the same breakdown.</p>
      <p lang="km" className="mt-1 font-khmer text-xs text-muted-foreground">ចម្លងឃ្លាពីវីដេអូ ឬភាពយន្តដែលអ្នកមើល ហើយបិទភ្ជាប់នៅទីនេះ។</p>
      <textarea
        data-testid="own-line-input"
        value={draft}
        maxLength={400}
        onChange={(e) => setDraft(e.target.value)}
        rows={3}
        placeholder="e.g. Yeah, well, I couldn't have gone anyway, my mom was pissed about Thanksgiving."
        className="mt-4 w-full resize-none rounded-2xl border border-border bg-white p-4 font-serif text-lg outline-none focus:border-primary"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Segment testId="own-line-accent" options={ACCENTS} value={accent} onChange={setAccent} />
        <Segment testId="own-line-speed" options={LADDER} value={speed} onChange={setSpeed} />
        <button data-testid="own-line-study-btn" disabled={draft.trim().length < 2} onClick={() => setText(draft.trim())} className="rounded-full bg-primary px-6 py-2.5 font-semibold text-primary-foreground disabled:opacity-50">
          Break it down
        </button>
      </div>
      {text && <div className="mt-6 border-t border-border pt-6"><LineStudy key={`${text}-${accent}`} text={text} accent={accent} speed={speed} testId="own-line-study" /></div>}
    </section>
  );
};

export default function Scenes() {
  const [scenes, setScenes] = useState(null);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    api.get("/scenes").then(({ data }) => setScenes(data)).catch(() => toast.error("Could not load scenes."));
  }, []);

  if (openId) return <SceneView id={openId} onBack={() => setOpenId(null)} />;

  return (
    <div data-testid="scenes-page" className="space-y-10">
      <div>
        <p className="eyebrow">Scene study</p>
        <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">Study a scene, line by line.</h1>
        <p className="mt-4 max-w-2xl text-stone-600">
          Watch a short conversation, then break every line into thought groups: which words are stressed,
          which ones shrink, link or drop sounds. Back-chain long lines until you can say them at full speed.
        </p>
        <p lang="km" className="mt-2 max-w-2xl font-khmer text-sm leading-loose text-muted-foreground">
          ឃ្លាវែង? កាត់វាជាដុំតូចៗ ស្តាប់ពាក្យដែលសង្កត់ ហើយហាត់ពីដុំចុងក្រោយមកមុខ។
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {(scenes || []).map((s, i) => (
          <button key={s.id} data-testid={`scene-card-${s.id}`} onClick={() => setOpenId(s.id)} className={`rise rise-${i} group rounded-2xl border border-border bg-white p-6 text-left transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_10px_30px_-12px_rgba(28,25,23,0.18)]`}>
            <div className="flex items-center justify-between">
              <Clapperboard size={18} className="text-primary" />
              <span className="font-mono text-xs text-muted-foreground">{s.accent === "us" ? "American" : "British"} · {s.line_count} lines</span>
            </div>
            <h3 className="mt-4 font-serif text-2xl font-medium group-hover:text-primary">{s.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{s.setting}</p>
          </button>
        ))}
      </div>
      <OwnLine />
    </div>
  );
}
