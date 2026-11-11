import { useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { speak, stopAudio } from "@/lib/audio";
import { Techniques } from "./Techniques";
import { saveHistory } from "@/lib/history";
import { Questions } from "./Questions";
import { Highlighted, scrollToMark } from "./ReadingSet";

export const ListeningSet = ({ set, exam, onComplete, examMode, mockId }) => {
  const accent = exam === "ielts" ? "uk" : "us";
  const [line, setLine] = useState(-1);
  const [plays, setPlays] = useState(0);
  const [done, setDone] = useState(false);
  const [evidence, setEvidence] = useState(null);
  const run = useRef(0);

  const play = async () => {
    if (line >= 0) { run.current++; stopAudio(); setLine(-1); return; }
    const id = ++run.current;
    setPlays((p) => p + 1);
    for (let i = 0; i < set.script.length; i++) {
      if (run.current !== id) return;
      setLine(i);
      await speak(set.script[i].text, accent, "normal", set.script[i].speaker);
    }
    if (run.current === id) setLine(-1);
  };
  const submit = async (correct, total, answers) => {
    setDone(true);
    let score = null;
    try {
      ({ data: { score } } = await api.post("/practice/result", { exam, skill: "listening", correct, total }));
    } catch {
      toast.error("Could not save your result.");
    }
    if (examMode) saveHistory({ exam, skill: "listening", score, detail: `${correct}/${total}`, title: set.title, mock_id: mockId,
      review: { context: set.context, script: set.script, questions: set.questions, answers } });
    onComplete?.({ skill: "listening", score, detail: `${correct}/${total}` });
  };
  const limit = exam === "ielts" ? 1 : 2;

  return (
    <div data-testid="listening-set" className="space-y-6">
      {(!examMode || done) && <Techniques items={set.techniques} />}
      <div className="rounded-2xl border border-border bg-white p-6">
        <h3 className="font-serif text-2xl font-medium">{set.title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{set.context}</p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button data-testid="listening-set-play-btn" onClick={play} disabled={line < 0 && plays >= limit && !done}
            className={`inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold disabled:opacity-40 ${line >= 0 ? "bg-foreground text-background" : "bg-primary text-primary-foreground"}`}>
            {line >= 0 ? <Square size={15} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
            {line >= 0 ? `Playing ${line + 1}/${set.script.length}` : done ? "Play again" : `Play recording (${limit - plays} left)`}
          </button>
          <p className="text-xs text-muted-foreground">Read the questions first. In the real {exam === "ielts" ? "IELTS test you hear it once" : "test you hear it once or twice"}.</p>
        </div>
        {done && (
          <div data-testid="listening-transcript" className="mt-6 space-y-2 border-t border-border pt-5">
            <p className="eyebrow">Transcript</p>
            {set.script.map((l, i) => (
              <p key={i} className={`font-serif text-lg ${line === i ? "text-primary" : ""}`}>
                <b className="mr-2 font-sans text-xs uppercase text-muted-foreground">{l.name}</b>
                <Highlighted text={l.text} evidence={evidence} testId="listening-evidence" />
              </p>
            ))}
          </div>
        )}
      </div>
      <Questions examMode={examMode} questions={set.questions} onSubmit={submit} onLocate={(e) => { setEvidence(e); scrollToMark(); }} />
    </div>
  );
};
