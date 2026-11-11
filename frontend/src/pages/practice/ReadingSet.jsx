import { useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { findEvidence } from "@/lib/practice";
import { Techniques } from "./Techniques";
import { saveHistory } from "@/lib/history";
import { Questions } from "./Questions";

export const Highlighted = ({ text, evidence, testId }) => {
  const parts = findEvidence(text, evidence);
  if (!parts) return <span>{text}</span>;
  return (
    <span>
      {parts[0]}
      <mark data-testid={testId} className="evidence-mark rounded bg-amber-200 px-0.5">{parts[1]}</mark>
      {parts[2]}
    </span>
  );
};

export const scrollToMark = () => setTimeout(() => document.querySelector(".evidence-mark")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);

const READ_MIN = { ielts: 20, toefl: 12, duolingo: 7 };

export const ReadingSet = ({ set, exam, onComplete, examMode, mockId }) => {
  const [deadline] = useState(() => (examMode ? Date.now() + READ_MIN[exam] * 60000 : null));
  const [evidence, setEvidence] = useState(null);
  const [res, setRes] = useState(null);
  const box = useRef(null);
  const locate = (e) => { setEvidence(e); scrollToMark(); };
  const submit = async (correct, total, answers) => {
    let score = null;
    try {
      const { data } = await api.post("/practice/result", { exam, skill: "reading", correct, total });
      setRes(data);
      score = data.score;
    } catch {
      toast.error("Could not save your result.");
    }
    if (examMode) saveHistory({ exam, skill: "reading", score, detail: `${correct}/${total}`, title: set.title, mock_id: mockId,
      review: { passage: set.passage, questions: set.questions, answers } });
    onComplete?.({ skill: "reading", score, detail: `${correct}/${total}` });
  };
  return (
    <div data-testid="reading-set" className="space-y-6">
      {(!examMode || res) && <Techniques items={set.techniques} />}
      <div className="grid gap-6 lg:grid-cols-2">
        <article ref={box} className="rounded-2xl border border-border bg-white p-6 lg:sticky lg:top-20 lg:max-h-[78vh] lg:overflow-y-auto">
          <h3 className="font-serif text-2xl font-medium">{set.title}</h3>
          <div data-testid="reading-passage" className="mt-4 space-y-4 font-serif text-lg leading-relaxed">
            {set.passage.split(/\n\n+/).map((p, i) => <p key={i}><Highlighted text={p} evidence={evidence} testId="reading-evidence" /></p>)}
          </div>
        </article>
        <div>
          <Questions questions={set.questions} onSubmit={submit} onLocate={locate} examMode={examMode} deadline={deadline} />
          {res && <p data-testid="reading-estimate" className="mt-2 text-sm text-muted-foreground">Estimated {exam.toUpperCase()} reading ≈ <b className="text-foreground">{exam === "ielts" ? Number(res.score).toFixed(1) : res.score}</b> (from this set only)</p>}
        </div>
      </div>
    </div>
  );
};
