import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PatternList } from "./connected/PatternList";
import { PatternView } from "./connected/PatternView";

export default function Connected() {
  const [patterns, setPatterns] = useState(null);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    api.get("/connected").then(({ data }) => setPatterns(data)).catch(() => toast.error("Could not load patterns. Please refresh."));
  }, []);

  const onProgress = (id, data) =>
    setPatterns((ps) => ps.map((p) => (p.id === id ? { ...p, level: data.level, best: data.best } : p)));

  if (!patterns) return <p className="py-20 text-center text-muted-foreground">Loading…</p>;
  const open = patterns.find((p) => p.id === openId);
  if (open) return <PatternView key={open.id} p={open} onBack={() => setOpenId(null)} onProgress={onProgress} />;

  const mastered = patterns.filter((p) => p.level >= 3).length;
  return (
    <div data-testid="connected-page">
      <p className="eyebrow">Fast speech · Connected speech</p>
      <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">Catch fast speech.</h1>
      <p className="mt-4 max-w-2xl text-stone-600">
        Native speakers join words and swallow sounds. Learn each pattern, hear a sentence speed up from 0.75x to 1.5x,
        and unlock the next speed by scoring 90%.
      </p>
      <p lang="km" className="mt-2 max-w-2xl font-khmer text-sm leading-loose text-muted-foreground">
        រៀនច្បាប់នីមួយៗ ស្តាប់ឃ្លាដែលឡើងល្បឿនពី 0.75x ដល់ 1.5x ហើយសរសេរនូវអ្វីដែលអ្នកឮ។ ត្រូវបាន 90% ដើម្បីបើកល្បឿនបន្ទាប់។
      </p>
      <p data-testid="connected-mastered-count" className="mt-6 text-sm font-semibold">{mastered} of {patterns.length} patterns mastered</p>
      <div className="mt-6">
        <PatternList patterns={patterns} onOpen={setOpenId} />
      </div>
    </div>
  );
}
