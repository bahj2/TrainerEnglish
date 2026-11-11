import { Link } from "react-router-dom";
import { Bookmark } from "lucide-react";

export const LevelPill = ({ level }) => (
  <span className="rounded-full bg-accent px-2 py-0.5 font-mono text-[11px] font-medium text-accent-foreground">{level}</span>
);

export const WordTile = ({ w, onToggle, className = "" }) => (
  <div data-testid={`word-tile-${w.id}`} className={`group relative rounded-2xl border border-border bg-white p-5 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_30px_-12px_rgba(28,25,23,0.18)] ${className}`}>
    <Link to={`/word/${w.id}`} data-testid={`word-link-${w.id}`} className="block">
      <div className="flex items-center gap-2">
        <LevelPill level={w.level} />
        <span className="text-xs italic text-muted-foreground">{w.pos}</span>
      </div>
      <h3 className="mt-3 font-serif text-2xl font-medium tracking-tight group-hover:text-primary">{w.word}</h3>
      <p className="mt-0.5 font-mono text-xs text-muted-foreground">{w.us}</p>
      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-stone-600">{w.definition}</p>
    </Link>
    {onToggle && (
      <button
        data-testid={`word-save-toggle-${w.id}`}
        onClick={() => onToggle(w)}
        aria-label={w.saved ? "Remove from My Words" : "Save to My Words"}
        className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
      >
        <Bookmark size={18} className={w.saved ? "fill-primary text-primary" : ""} />
      </button>
    )}
  </div>
);
