import { useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { speak, stopAudio } from "@/lib/audio";

export const LADDER = [
  { value: "slow", label: "0.75x" },
  { value: "normal", label: "1x" },
  { value: "xfast", label: "1.5x" },
];

// Plays the same text at each ladder step up to `upTo` (index), highlighting the current step
export const LadderPlay = ({ text, accent, upTo, testId = "ladder-play-btn" }) => {
  const [step, setStep] = useState(-1);
  const run = useRef(0);

  const play = async () => {
    if (step >= 0) {
      run.current++;
      stopAudio();
      setStep(-1);
      return;
    }
    const id = ++run.current;
    for (let i = 0; i <= upTo; i++) {
      if (run.current !== id) return;
      setStep(i);
      await speak(text, accent, LADDER[i].value);
      if (run.current !== id) return;
      await new Promise((r) => setTimeout(r, 450));
    }
    if (run.current === id) setStep(-1);
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      <button
        type="button"
        data-testid={testId}
        onClick={play}
        className={`relative isolate inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-semibold transition-[transform,background-color] hover:scale-[1.02] active:scale-95 ${
          step >= 0 ? "bg-foreground text-background" : "bg-primary text-primary-foreground hover:bg-[#A84C2A]"
        }`}
      >
        {step >= 0 ? <Square size={16} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
        {step >= 0 ? "Stop" : "Play speed ladder"}
      </button>
      <div className="flex items-center gap-1.5" data-testid={`${testId}-steps`}>
        {LADDER.slice(0, upTo + 1).map((l, i) => (
          <span
            key={l.value}
            data-testid={`${testId}-step-${l.value}`}
            className={`rounded-full px-3 py-1 font-mono text-xs transition-colors duration-300 ${
              step === i ? "bg-primary text-primary-foreground" : step > i ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            {l.label}
          </span>
        ))}
      </div>
    </div>
  );
};
