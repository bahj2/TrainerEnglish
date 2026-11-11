import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { compareWords } from "@/lib/text";
import { PlayButton } from "@/components/PlayButton";
import { LadderPlay } from "./LadderPlay";

// One sentence: climb the ladder, type at the target speed, see what was missed
export const LadderItem = ({ s, accent, speedIdx, speed, onDone, isLast }) => {
  const [typed, setTyped] = useState("");
  const [res, setRes] = useState(null);

  return (
    <div>
      <LadderPlay text={s.text} accent={accent} upTo={speedIdx} />
      <div className="mt-4 flex items-center gap-3 text-sm text-muted-foreground">
        <PlayButton text={s.text} accent={accent} speed={speed} size="sm" variant="outline" testId="connected-replay-target-btn" />
        Replay at your test speed only
      </div>
      <textarea
        data-testid="connected-type-input"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        disabled={!!res}
        rows={2}
        placeholder="Type the full sentence you heard (write 'going to', not 'gonna')…"
        className="mt-6 w-full resize-none rounded-2xl border border-border bg-white p-4 font-serif text-xl outline-none focus:border-primary"
      />
      {res && (
        <div data-testid="connected-feedback" className="rise mt-4 space-y-3 rounded-2xl bg-muted p-5">
          <p className="eyebrow" data-testid="connected-item-score">{res.score >= 90 ? "Spot on" : `${res.score}% correct`}</p>
          <p className="flex flex-wrap gap-1.5 font-serif text-xl">
            {res.words.map((w, i) => (
              <span key={i} className={w.ok ? "text-emerald-700" : "rounded bg-red-100 px-1 text-red-700"}>{w.word}</span>
            ))}
          </p>
          <div className="rounded-xl border border-primary/25 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">What it really sounds like</p>
            <p data-testid="connected-sounds-like" className="mt-1 font-mono text-base">{s.sounds}</p>
            <p className="mt-1 text-sm text-muted-foreground">Written: {s.text}</p>
          </div>
        </div>
      )}
      <div className="mt-6">
        {res ? (
          <button data-testid="connected-next-btn" onClick={() => onDone(res.score)} className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 font-semibold text-background">
            {isLast ? "See result" : "Next"} <ArrowRight size={17} />
          </button>
        ) : (
          <button data-testid="connected-check-btn" onClick={() => setRes(compareWords(s.text, typed))} disabled={!typed.trim()} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-50">
            Check
          </button>
        )}
      </div>
    </div>
  );
};
