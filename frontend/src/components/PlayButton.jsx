import { useState } from "react";
import { Play, Square, Loader2 } from "lucide-react";
import { speak, stopAudio } from "@/lib/audio";

const SIZES = {
  lg: "h-20 w-20",
  md: "h-12 w-12",
  sm: "h-9 w-9",
};
const ICON = { lg: 30, md: 20, sm: 15 };

export const PlayButton = ({ text, accent = "us", speed = "normal", speaker = "a", size = "md", testId, label, variant = "solid" }) => {
  const [state, setState] = useState("idle");

  const onClick = async () => {
    if (state !== "idle") {
      stopAudio();
      setState("idle");
      return;
    }
    setState("loading");
    const t = setTimeout(() => setState((s) => (s === "loading" ? "playing" : s)), 350);
    try {
      await speak(text, accent, speed, speaker);
    } finally {
      clearTimeout(t);
      setState("idle");
    }
  };

  const solid = variant === "solid";
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      aria-label={label || "Play audio"}
      className={`relative isolate inline-flex shrink-0 items-center justify-center rounded-full transition-[transform,background-color] duration-200 hover:scale-105 active:scale-95 ${SIZES[size]} ${
        solid ? "bg-primary text-primary-foreground hover:bg-[#A84C2A]" : "border border-border bg-white text-primary hover:bg-accent"
      } ${state === "playing" ? "pulse-ring text-[#C25E38]" : ""}`}
    >
      <span className={solid ? "text-primary-foreground" : "text-primary"}>
        {state === "loading" ? (
          <Loader2 size={ICON[size]} className="animate-spin" />
        ) : state === "playing" ? (
          <Square size={ICON[size] - 4} fill="currentColor" />
        ) : (
          <Play size={ICON[size]} fill="currentColor" className="translate-x-[1px]" />
        )}
      </span>
    </button>
  );
};
