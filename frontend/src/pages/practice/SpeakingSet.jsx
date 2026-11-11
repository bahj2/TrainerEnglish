import { useState } from "react";
import { Bi, Techniques } from "./Techniques";
import { OpenTask } from "../exam/OpenTask";
import { saveHistory } from "@/lib/history";

export const SpeakingSet = ({ set, exam, onComplete, examMode, mockId }) => {
  const [scores, setScores] = useState({});
  const [results, setResults] = useState({});
  const accent = exam === "ielts" ? "uk" : "us";
  const n = set.questions.length;

  const done = (i) => (r) => {
    const next = { ...scores, [i]: r.score };
    setScores(next);
    const allRes = { ...results, [i]: r };
    setResults(allRes);
    const vals = Object.values(next).map(Number);
    if (vals.length === n) {
      const avg = vals.reduce((a, b) => a + b, 0) / n;
      const score = exam === "ielts" ? Math.round(avg * 2) / 2 : exam === "toefl" ? Math.round(avg) : 5 * Math.round(avg / 5);
      if (examMode) saveHistory({ exam, skill: "speaking", score, detail: `${n} answer${n === 1 ? "" : "s"}`, title: set.title, mock_id: mockId,
        review: { questions: set.questions.map((q, k) => ({ part: q.part, prompt: q.prompt, result: allRes[k] })) } });
      onComplete?.({ skill: "speaking", score, detail: `${n} answer${n === 1 ? "" : "s"}` });
    }
  };

  return (
    <div data-testid="speaking-set" className="space-y-6">
      {!examMode && <Techniques items={set.techniques} />}
      <ol className="space-y-4">
        {set.questions.map((q, i) => (
          <li key={i} data-testid={`speaking-q-${i}`} className="rounded-2xl border border-border bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{q.part}</span>
              {scores[i] !== undefined && <span className="font-mono text-sm text-emerald-700">score {scores[i]}</span>}
            </div>
            <OpenTask task={{ id: "custom", exam, kind: "open", part: q.part, prompt: q.prompt, seconds: q.seconds || 45, prep: q.prep || 0 }}
              exam={exam} accent={accent} onDone={done(i)} />
            {q.how_to_en && (!examMode || scores[i] !== undefined) && <Bi className="mt-4 rounded-xl bg-accent p-3" en={`Technique: ${q.how_to_en}`} km={q.how_to_km} />}
          </li>
        ))}
      </ol>
    </div>
  );
};
