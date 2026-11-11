import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { PlayButton } from "@/components/PlayButton";
import { Segment, ACCENTS } from "@/components/PracticeSettings";
import { StressPattern } from "./WordPage";

const PhraseBack = ({ w, accent }) => (
  <div className="flip-face flip-back absolute inset-0 flex flex-col justify-start overflow-y-auto rounded-3xl sm:justify-center border border-border bg-white p-8">
    <div className="flex items-center gap-3">
      <p className="font-serif text-4xl font-medium">{w.phrase}</p>
      <PlayButton text={w.phrase} accent={accent} size="sm" variant="outline" testId="review-back-play-btn" />
    </div>
    {w.sounds_like && <p className="mt-1 font-mono text-sm text-muted-foreground">sounds like: {w.sounds_like}</p>}
    <p data-testid="review-definition" className="mt-4 text-lg">{w.meaning_en}</p>
    {w.meaning_km && <p lang="km" className="mt-1 font-khmer leading-loose text-stone-600">{w.meaning_km}</p>}
    {w.formal && <p className="mt-2 text-sm text-muted-foreground">Formal: <b>{w.formal}</b></p>}
    {w.sentence && <p className="mt-4 border-l-2 border-primary/40 pl-4 font-serif text-lg italic text-stone-600">“{w.sentence}”</p>}
  </div>
);

const RATINGS = [
  { v: "forgot", l: "Forgot", c: "bg-red-600 hover:bg-red-700" },
  { v: "hard", l: "Hard", c: "bg-amber-600 hover:bg-amber-700" },
  { v: "good", l: "Good", c: "bg-emerald-700 hover:bg-emerald-800" },
  { v: "easy", l: "Easy", c: "bg-sky-700 hover:bg-sky-800" },
];

export default function Review() {
  const [cards, setCards] = useState(null);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [accent, setAccent] = useState("us");

  useEffect(() => {
    api.get("/review/due").then(({ data }) => setCards(data));
  }, []);

  if (!cards) return <p className="py-20 text-center text-muted-foreground">Loading…</p>;

  const header = (
    <>
      <p className="eyebrow">Review</p>
      <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">Make it stick.</h1>
    </>
  );

  if (idx >= cards.length)
    return (
      <div data-testid="review-page">
        {header}
        <div data-testid="review-empty" className="rise mt-10 rounded-3xl border border-border bg-white p-10 text-center">
          <p className="font-serif text-3xl">{cards.length ? `All ${cards.length} reviewed. Nicely done.` : "Nothing due right now."}</p>
          <p className="mt-3 text-muted-foreground">Saved words and notebook phrases come back after 1, 3, 7, 14 and 30 days.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/library" data-testid="review-library-link" className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">Find more words</Link>
            <Link to="/notebook" data-testid="review-notebook-link" className="rounded-full border border-border bg-white px-6 py-3 font-semibold">Add phrases from a film</Link>
          </div>
        </div>
      </div>
    );

  const w = cards[idx];
  const isPhrase = w.kind === "phrase";
  const label = isPhrase ? w.phrase : w.word;
  const rate = async (r) => {
    const { data } = await api.post(isPhrase ? `/notebook/${w.id}/review` : `/review/${w.id}`, { rating: r });
    toast(`“${label}” back in ${data.interval_days} day${data.interval_days > 1 ? "s" : ""}`);
    setFlipped(false);
    setIdx(idx + 1);
  };

  return (
    <div data-testid="review-page">
      {header}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <p data-testid="review-progress" className="text-sm font-semibold text-muted-foreground">Card {idx + 1} of {cards.length}</p>
        <Segment testId="review-accent" options={ACCENTS} value={accent} onChange={setAccent} />
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${(idx / cards.length) * 100}%` }} />
      </div>

      <div className="flip-card mt-8">
        <div className={`flip-inner relative min-h-[480px] sm:min-h-[380px] ${flipped ? "flipped" : ""}`}>
          <div className="flip-face absolute inset-0 flex flex-col items-center justify-center rounded-3xl border border-border bg-white p-8 text-center">
            <PlayButton key={w.id} text={label} accent={accent} size="lg" testId="review-play-btn" />
            {isPhrase && <p className="mt-6 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{w.type} · from {w.source || "my notebook"}</p>}
            <p data-testid="review-word" className="mt-4 font-serif text-5xl font-medium">{label}</p>
            <p className="mt-3 text-muted-foreground">Can you recall what it means?</p>
            <button data-testid="review-reveal-btn" onClick={() => setFlipped(true)} className="mt-8 rounded-full bg-foreground px-7 py-3 font-semibold text-background">Reveal</button>
          </div>
          {isPhrase ? <PhraseBack w={w} accent={accent} /> : <div className="flip-face flip-back absolute inset-0 flex flex-col justify-center rounded-3xl border border-border bg-white p-8">
            <div className="flex items-center gap-3">
              <p className="font-serif text-4xl font-medium">{w.word}</p>
              <PlayButton text={w.word} accent={accent} size="sm" variant="outline" testId="review-back-play-btn" />
            </div>
            <p className="mt-1 font-mono text-sm text-muted-foreground">{accent === "us" ? w.us : w.uk} · {w.pos}</p>
            <StressPattern w={w} className="mt-1" />
            <p data-testid="review-definition" className="mt-5 text-lg">{w.definition}</p>
            <p className="mt-4 border-l-2 border-primary/40 pl-4 font-serif text-lg italic text-stone-600">“{w.examples[0]}”</p>
          </div>}
        </div>
      </div>

      {flipped && (
        <div className="rise mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {RATINGS.map((r) => (
            <button key={r.v} data-testid={`flashcard-${r.v}-btn`} onClick={() => rate(r.v)} className={`rounded-2xl py-4 font-semibold text-white transition-colors ${r.c}`}>
              {r.l}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
