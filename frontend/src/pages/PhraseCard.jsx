import { useState } from "react";
import { Bookmark, Check, ChevronDown, Trash2 } from "lucide-react";
import { PlayButton } from "@/components/PlayButton";
import { LineStudy } from "./scenes/LineStudy";

const TYPE_STYLE = {
  "phrasal verb": "bg-sky-50 text-sky-800",
  idiom: "bg-amber-50 text-amber-800",
  expression: "bg-emerald-50 text-emerald-800",
  word: "bg-accent text-accent-foreground",
};

export const TypeBadge = ({ type }) => (
  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${TYPE_STYLE[type] || TYPE_STYLE.word}`}>{type}</span>
);

export const PhraseCard = ({ it, accent, onSave, onDelete, idx }) => {
  const [open, setOpen] = useState(false);
  return (
    <div data-testid={`phrase-card-${idx}`} className="rounded-2xl border border-border bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <TypeBadge type={it.type} />
            {it.level && <span className="font-mono text-[11px] text-muted-foreground">{it.level}</span>}
          </div>
          <div className="mt-2 flex items-center gap-3">
            <PlayButton text={it.phrase} accent={accent} size="sm" variant="outline" testId={`phrase-play-${idx}`} />
            <h3 data-testid={`phrase-text-${idx}`} className="font-serif text-2xl font-medium">{it.phrase}</h3>
          </div>
          {it.sounds_like && <p className="mt-1 font-mono text-xs text-muted-foreground">sounds like: {it.sounds_like}</p>}
        </div>
        {onSave && (
          <button
            data-testid={`phrase-save-${idx}`}
            disabled={it.saved}
            onClick={() => onSave(it)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${it.saved ? "bg-emerald-50 text-emerald-800" : "bg-primary text-primary-foreground hover:bg-[#A84C2A]"}`}
          >
            {it.saved ? <Check size={15} /> : <Bookmark size={15} />} {it.saved ? "Saved" : "Save"}
          </button>
        )}
        {onDelete && (
          <button data-testid={`phrase-delete-${idx}`} onClick={() => onDelete(it)} aria-label="Remove" className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-red-600">
            <Trash2 size={16} />
          </button>
        )}
      </div>
      <p className="mt-3 leading-relaxed">{it.meaning_en}</p>
      {it.meaning_km && <p lang="km" className="mt-1 font-khmer text-sm leading-loose text-stone-600">{it.meaning_km}</p>}
      {it.formal && <p className="mt-2 text-sm text-muted-foreground">More formal: <b className="text-foreground">{it.formal}</b></p>}
      {it.sentence && (
        <div className="mt-4 rounded-xl bg-muted p-3">
          <div className="flex items-start gap-3">
            <PlayButton text={it.sentence} accent={accent} size="sm" variant="outline" testId={`phrase-sentence-play-${idx}`} />
            <p className="pt-1 font-serif text-lg italic text-stone-700">“{it.sentence}”</p>
          </div>
          <button data-testid={`phrase-breakdown-toggle-${idx}`} onClick={() => setOpen(!open)} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">
            <ChevronDown size={15} className={`transition-transform ${open ? "rotate-180" : ""}`} /> {open ? "Hide breakdown" : "Break down this line"}
          </button>
          {open && <div className="mt-4 rounded-xl bg-white p-4"><LineStudy text={it.sentence} accent={accent} speed="normal" testId={`phrase-line-study-${idx}`} /></div>}
        </div>
      )}
      {it.source && onDelete && <p className="mt-3 text-xs text-muted-foreground">From: {it.source}</p>}
    </div>
  );
};
