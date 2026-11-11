import { useRef, useState } from "react";
import { ListEnd, Square } from "lucide-react";
import { speak, stopAudio } from "@/lib/audio";

// Back-chaining: last chunk, then last two, ... up to the full line
export const BackChain = ({ groups, accent, speed, speaker }) => {
  const [step, setStep] = useState(-1);
  const run = useRef(0);
  const n = groups.length;

  const play = async () => {
    if (step >= 0) {
      run.current++;
      stopAudio();
      setStep(-1);
      return;
    }
    const id = ++run.current;
    for (let i = n - 1; i >= 0; i--) {
      if (run.current !== id) return;
      setStep(i);
      await speak(groups.slice(i).map((g) => g.text).join(" "), accent, speed, speaker);
      if (run.current !== id) return;
      await new Promise((r) => setTimeout(r, 500));
    }
    if (run.current === id) setStep(-1);
  };

  return (
    <div className="rounded-2xl bg-muted p-4">
      <button data-testid="backchain-play-btn" onClick={play} className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold ${step >= 0 ? "bg-foreground text-background" : "bg-primary text-primary-foreground hover:bg-[#A84C2A]"}`}>
        {step >= 0 ? <Square size={14} fill="currentColor" /> : <ListEnd size={16} />}
        {step >= 0 ? "Stop" : "Back-chain the line"}
      </button>
      <p className="mt-3 font-serif text-lg leading-relaxed" data-testid="backchain-display">
        {groups.map((g, i) => (
          <span key={i} className={`transition-colors duration-300 ${step >= 0 && i >= step ? "font-semibold text-primary" : step >= 0 ? "text-muted-foreground/50" : ""}`}>
            {g.text}{" "}
          </span>
        ))}
      </p>
      <p lang="km" className="mt-1 font-khmer text-xs text-muted-foreground">ស្តាប់ពីដុំចុងក្រោយ រួចបន្ថែមម្តងមួយដុំ រហូតដល់ឃ្លាពេញ — និយាយតាមរាល់ជំហាន។</p>
    </div>
  );
};
