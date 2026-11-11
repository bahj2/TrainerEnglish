import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Sparkles, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { Segment, ACCENTS } from "@/components/PracticeSettings";
import { PhraseCard } from "./PhraseCard";

const SAMPLE = `What do you want from me?
Yes.
My grandma wanted me to tell you that she missed you at Christmas.
Yeah, well, I couldn't have gone anyway. My mom was pissed about Thanksgiving.
I can't put up with this anymore. We need to figure it out before it all falls apart.`;

const Extractor = ({ accent, onSaved }) => {
  const [source, setSource] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState(null);

  const run = async () => {
    setBusy(true);
    try {
      const { data } = await api.post("/notebook/extract", { text, source });
      setItems(data);
      if (!data.length) toast("No useful phrases found. Try a longer piece of dialogue.");
    } catch (e) {
      toast.error(errMsg(e, "Could not read this transcript"));
    } finally {
      setBusy(false);
    }
  };

  const save = async (it) => {
    try {
      await api.post("/notebook", { ...it, source });
      setItems((xs) => xs.map((x) => (x.phrase === it.phrase ? { ...x, saved: true } : x)));
      toast.success(`Saved “${it.phrase}” — it will come up in Review`);
      onSaved();
    } catch (e) {
      toast.error(errMsg(e, "Could not save"));
    }
  };

  return (
    <section className="rounded-3xl border border-border bg-white p-6 sm:p-8">
      <h2 className="font-serif text-2xl font-medium">Add a scene you watched</h2>
      <p className="mt-1 text-sm text-muted-foreground">Copy subtitles or a transcript (e.g. from YouTube “Show transcript” or Language Reactor) and paste it here.</p>
      <p lang="km" className="mt-1 font-khmer text-xs text-muted-foreground">ចម្លងអក្សររត់ពីរឿង ឬវីដេអូដែលអ្នកមើល ហើយបិទភ្ជាប់ — AI នឹងជ្រើសរើសពាក្យ phrasal verbs និង idioms សំខាន់ៗ។</p>
      <input
        data-testid="notebook-source-input"
        value={source}
        maxLength={120}
        onChange={(e) => setSource(e.target.value)}
        placeholder="Film / series / video name (e.g. Friends S1E1)"
        className="mt-5 h-11 w-full rounded-full border border-border bg-white px-4 text-sm outline-none focus:border-primary"
      />
      <textarea
        data-testid="notebook-text-input"
        value={text}
        maxLength={6000}
        onChange={(e) => setText(e.target.value)}
        rows={7}
        placeholder="Paste the dialogue here…"
        className="mt-3 w-full resize-y rounded-2xl border border-border bg-white p-4 font-serif text-lg outline-none focus:border-primary"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button data-testid="notebook-extract-btn" onClick={run} disabled={busy || text.trim().length < 20} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-[#A84C2A] disabled:opacity-50">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />} {busy ? "Finding useful phrases… (~20s)" : "Find words & phrases"}
        </button>
        <button data-testid="notebook-sample-btn" onClick={() => { setText(SAMPLE); setSource("Sample scene"); }} className="text-sm font-medium text-muted-foreground underline-offset-4 hover:underline">
          Try a sample
        </button>
        <span className="ml-auto font-mono text-xs text-muted-foreground">{text.length}/6000</span>
      </div>
      {items && (
        <div data-testid="notebook-results" className="rise mt-8 space-y-4">
          <p className="eyebrow">{items.length} useful items found</p>
          {items.map((it, i) => <PhraseCard key={it.phrase + i} idx={`new-${i}`} it={it} accent={accent} onSave={save} />)}
        </div>
      )}
    </section>
  );
};

export default function Notebook() {
  const [accent, setAccent] = useState("us");
  const [saved, setSaved] = useState(null);

  const load = () => api.get("/notebook").then(({ data }) => setSaved(data)).catch(() => toast.error("Could not load your notebook."));
  useEffect(() => { load(); }, []);

  const remove = async (it) => {
    await api.delete(`/notebook/${it.id}`);
    setSaved((xs) => xs.filter((x) => x.id !== it.id));
    toast(`Removed “${it.phrase}”`);
  };

  return (
    <div data-testid="notebook-page" className="space-y-10">
      <div>
        <p className="eyebrow">Movie notebook</p>
        <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">Learn from what you watch.</h1>
        <p className="mt-4 max-w-2xl text-stone-600">Paste dialogue from any film, series or video. Get the phrasal verbs, idioms and words worth learning — explained in English and Khmer — then save them to Review with the original line.</p>
        <div className="mt-6"><Segment testId="notebook-accent" options={ACCENTS} value={accent} onChange={setAccent} /></div>
      </div>
      <Extractor accent={accent} onSaved={load} />
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-serif text-2xl font-medium sm:text-3xl">My notebook <span data-testid="notebook-count" className="text-muted-foreground">({saved?.length ?? 0})</span></h2>
          {saved?.length > 0 && (
            <Link to="/review" data-testid="notebook-review-link" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">Review now <ArrowRight size={15} /></Link>
          )}
        </div>
        {saved && saved.length === 0 && <p data-testid="notebook-empty" className="mt-4 text-muted-foreground">Nothing saved yet. Paste a scene above to start.</p>}
        <div className="mt-6 grid items-start gap-4 lg:grid-cols-2">
          {(saved || []).map((it, i) => <PhraseCard key={it.id} idx={`saved-${i}`} it={it} accent={accent} onDelete={remove} />)}
        </div>
      </section>
    </div>
  );
}
