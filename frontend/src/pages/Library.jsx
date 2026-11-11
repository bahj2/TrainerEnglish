import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { WordTile } from "@/components/WordTile";

const slug = (t) => t.toLowerCase().replace(/[^a-z]+/g, "-");

export default function Library() {
  const [words, setWords] = useState([]);
  const [themes, setThemes] = useState([]);
  const [theme, setTheme] = useState("all");
  const [q, setQ] = useState("");

  useEffect(() => {
    api.get("/words").then(({ data }) => setWords(data));
    api.get("/themes").then(({ data }) => setThemes(data));
  }, []);

  const shown = useMemo(
    () =>
      words.filter(
        (w) =>
          (theme === "all" || (theme === "saved" ? w.saved : w.theme === theme)) &&
          w.word.toLowerCase().includes(q.trim().toLowerCase())
      ),
    [words, theme, q]
  );

  const toggle = async (w) => {
    if (w.saved) await api.delete(`/words/${w.id}/save`);
    else await api.post(`/words/${w.id}/save`);
    setWords((ws) => ws.map((x) => (x.id === w.id ? { ...x, saved: !w.saved } : x)));
    toast.success(w.saved ? `Removed “${w.word}”` : `Saved “${w.word}” to My Words`);
  };

  const chips = [{ v: "all", l: "All" }, { v: "saved", l: "My words" }, ...themes.map((t) => ({ v: t, l: t }))];

  return (
    <div data-testid="library-page">
      <p className="eyebrow">Library</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
        <h1 className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">Word library</h1>
        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            data-testid="library-search-input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search words…"
            className="h-11 w-full rounded-full border border-border bg-white pl-10 pr-4 text-sm outline-none focus:border-primary"
          />
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        {chips.map((c) => (
          <button
            key={c.v}
            data-testid={`theme-filter-${slug(c.v)}`}
            onClick={() => setTheme(c.v)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              theme === c.v ? "border-foreground bg-foreground text-background" : "border-border bg-white text-stone-600 hover:border-stone-400"
            }`}
          >
            {c.l}
          </button>
        ))}
      </div>
      <p data-testid="library-count" className="mt-6 text-sm text-muted-foreground">{shown.length} words</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((w) => <WordTile key={w.id} w={w} onToggle={toggle} />)}
      </div>
      {words.length > 0 && shown.length === 0 && (
        <p className="mt-10 text-center text-muted-foreground">No words match. Try another search or theme.</p>
      )}
    </div>
  );
}
