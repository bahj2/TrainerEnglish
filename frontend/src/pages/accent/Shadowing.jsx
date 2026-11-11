import { useEffect, useState } from "react";
import { ArrowRight, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PlayButton } from "@/components/PlayButton";
import { Recorder } from "@/components/Recorder";

export default function Shadowing({ accent, speed, source }) {
  const [items, setItems] = useState([]);
  const [idx, setIdx] = useState(0);
  const [show, setShow] = useState(true);

  useEffect(() => {
    api.get("/drill/sentences", { params: { source, n: 10 } }).then(({ data }) => {
      if (data.fallback) toast("No saved words yet — using all words.");
      setItems(data.items);
      setIdx(0);
    });
  }, [source]);

  const item = items[idx];
  if (!item) return <p className="text-muted-foreground">Loading sentences…</p>;

  return (
    <div data-testid="shadowing-panel">
      <div className="flex items-center justify-between">
        <p className="eyebrow">Sentence {idx + 1} of {items.length}</p>
        <button data-testid="shadow-toggle-text-btn" onClick={() => setShow(!show)} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
          {show ? <EyeOff size={15} /> : <Eye size={15} />} {show ? "Hide text" : "Show text"}
        </button>
      </div>
      <p data-testid="shadow-sentence" className={`mt-6 font-serif text-2xl leading-relaxed transition-[filter] duration-300 sm:text-3xl ${show ? "" : "select-none blur-md"}`}>
        {item.sentence}
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-4 rounded-2xl bg-muted p-5">
        <PlayButton key={idx} text={item.sentence} accent={accent} speed={speed} size="md" testId="shadow-native-play-btn" />
        <p className="text-sm text-muted-foreground">1. Hear the native speaker &nbsp; 2. Repeat straight away &nbsp; 3. Compare</p>
      </div>
      <div className="mt-6">
        <Recorder key={idx} target={item.sentence} testId="shadow-record" hint="Tap the mic and shadow the sentence." />
      </div>
      <div className="mt-8 flex gap-3">
        <button data-testid="shadow-prev-btn" disabled={idx === 0} onClick={() => setIdx(idx - 1)} className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 font-medium disabled:opacity-40">
          <ArrowLeft size={16} /> Previous
        </button>
        <button data-testid="shadow-next-btn" disabled={idx >= items.length - 1} onClick={() => setIdx(idx + 1)} className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 font-medium text-background disabled:opacity-40">
          Next <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
