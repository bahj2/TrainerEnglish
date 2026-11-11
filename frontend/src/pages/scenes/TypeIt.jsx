import { useState } from "react";
import { compareWords } from "@/lib/text";

export const TypeIt = ({ text }) => {
  const [typed, setTyped] = useState("");
  const [res, setRes] = useState(null);
  return (
    <div>
      <textarea
        data-testid="scene-type-input"
        value={typed}
        onChange={(e) => { setTyped(e.target.value); setRes(null); }}
        rows={2}
        placeholder="Play the line, then type everything you hear…"
        className="w-full resize-none rounded-2xl border border-border bg-white p-4 font-serif text-xl outline-none focus:border-primary"
      />
      <button data-testid="scene-type-check-btn" disabled={!typed.trim()} onClick={() => setRes(compareWords(text, typed))} className="mt-3 rounded-full bg-primary px-6 py-2.5 font-semibold text-primary-foreground disabled:opacity-50">
        Check
      </button>
      {res && (
        <div data-testid="scene-type-feedback" className="rise mt-4 rounded-2xl bg-muted p-4">
          <p className="eyebrow">{res.score}% correct</p>
          <p className="mt-2 flex flex-wrap gap-1.5 font-serif text-xl">
            {res.words.map((w, i) => <span key={i} className={w.ok ? "text-emerald-700" : "rounded bg-red-100 px-1 text-red-700"}>{w.word}</span>)}
          </p>
        </div>
      )}
    </div>
  );
};
