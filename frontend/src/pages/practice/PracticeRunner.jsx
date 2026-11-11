import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { runJob } from "@/lib/practice";
import { ReadingSet } from "./ReadingSet";
import { ListeningSet } from "./ListeningSet";
import { WritingSet } from "./WritingSet";
import { SpeakingSet } from "./SpeakingSet";

const SETS = { reading: ReadingSet, listening: ListeningSet, writing: WritingSet, speaking: SpeakingSet };
const WAIT = { reading: "~60-90s", listening: "~60s", writing: "~30s", speaking: "~30s" };

// Generates one AI practice set for exam+skill and renders it
export const PracticeRunner = ({ exam, skill, topic = "", onComplete, auto = false, examMode = false, mockId = null }) => {
  const [set, setSet] = useState(null);
  const [busy, setBusy] = useState(false);
  const [started, setStarted] = useState(false);

  const gen = async () => {
    setBusy(true);
    setStarted(true);
    setSet(null);
    try {
      setSet(await runJob("/practice/generate", { exam, skill, topic }));
    } catch (e) {
      toast.error(e.message || "Could not create the practice set");
    } finally {
      setBusy(false);
    }
  };
  if (auto && !started) gen();

  const Comp = SETS[skill];
  return (
    <div>
      {!auto && (
        <button data-testid="practice-generate-btn" onClick={gen} disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-[#A84C2A] disabled:opacity-60">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />} {set ? "New practice set" : "Generate practice set"}
        </button>
      )}
      {busy && (
        <p data-testid="practice-loading" className="mt-6 flex items-center gap-2 text-muted-foreground">
          <Loader2 size={16} className="animate-spin" /> Writing an original {skill} set in real exam format… ({WAIT[skill]})
        </p>
      )}
      {set && <div className="mt-6"><Comp key={`${set.title}-${examMode}`} set={set} exam={exam} onComplete={onComplete} examMode={examMode} mockId={mockId} /></div>}
    </div>
  );
};
