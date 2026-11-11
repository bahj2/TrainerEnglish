import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { PlayButton } from "@/components/PlayButton";
import { BackChain } from "./BackChain";

const clean = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, "");

const GroupText = ({ text, stressed }) => {
  const set = new Set(stressed.flatMap((s) => s.split(/[,\s]+/)).map(clean));
  return text.split(/\s+/).map((w, i) => (
    <span key={i}>
      <span className={set.has(clean(w)) ? "font-semibold text-primary underline decoration-primary/40 decoration-2 underline-offset-4" : ""}>{w}</span>{" "}
    </span>
  ));
};

const Note = ({ n }) => (
  <li className="rounded-xl bg-white p-3">
    <p className="text-sm leading-relaxed">{n.en}</p>
    {n.km && <p lang="km" className="mt-1 font-khmer text-sm leading-loose text-stone-600">{n.km}</p>}
  </li>
);

export const Analysis = ({ text, accent, speed, speaker }) => {
  const [a, setA] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    setA(null);
    setErr(null);
    api.post("/analyze-line", { text, accent }).then(({ data }) => setA(data)).catch((e) => setErr(errMsg(e, "Analysis unavailable")));
  }, [text, accent]);

  if (err) return <p data-testid="analysis-error" className="text-sm text-red-600">{err}</p>;
  if (!a)
    return (
      <p data-testid="analysis-loading" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 size={15} className="animate-spin" /> Your coach is breaking this line down… (first time takes ~15s)
      </p>
    );

  return (
    <div data-testid="analysis-result" className="rise space-y-5">
      <p className="font-serif text-2xl leading-relaxed" data-testid="analysis-groups">
        {a.groups.map((g, i) => (
          <span key={i}>
            {i > 0 && <span className="mx-1 text-primary/50">/</span>}
            <GroupText text={g.text} stressed={g.stressed} />
          </span>
        ))}
      </p>
      <div className="space-y-4">
        {a.groups.map((g, i) => (
          <div key={i} data-testid={`analysis-group-${i}`} className="rounded-2xl border border-border p-4">
            <div className="flex flex-wrap items-center gap-3">
              <PlayButton text={g.text} accent={accent} speed={speed} speaker={speaker} size="sm" variant="outline" testId={`group-play-${i}`} />
              <span className="font-serif text-lg"><GroupText text={g.text} stressed={g.stressed} /></span>
              <span className="text-primary">→</span>
              <span data-testid={`group-sounds-${i}`} className="font-mono text-sm font-semibold">{g.sounds_like}</span>
            </div>
            {g.notes.length > 0 && <ul className="mt-3 space-y-2 rounded-xl bg-muted p-2">{g.notes.map((n, j) => <Note key={j} n={n} />)}</ul>}
          </div>
        ))}
      </div>
      {a.intonation?.en && (
        <div className="rounded-2xl border border-primary/25 bg-accent p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">Intonation</p>
          <p className="mt-1 text-sm">{a.intonation.en}</p>
          <p lang="km" className="mt-1 font-khmer text-sm leading-loose text-stone-600">{a.intonation.km}</p>
        </div>
      )}
      {a.groups.length > 1 && <BackChain groups={a.groups} accent={accent} speed={speed} speaker={speaker} />}
    </div>
  );
};
