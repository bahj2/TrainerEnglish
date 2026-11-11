import { useEffect, useRef, useState } from "react";
import { Mic, Square, Loader2, Timer } from "lucide-react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { PlayButton } from "@/components/PlayButton";
import { ExamFeedback } from "./ExamFeedback";

export const OpenTask = ({ task, exam, accent, onDone }) => {
  const [phase, setPhase] = useState("idle"); // idle | prep | rec | busy
  const [secs, setSecs] = useState(0);
  const [result, setResult] = useState(null);
  const mr = useRef(null);
  const started = useRef(0);

  useEffect(() => {
    if (phase !== "prep" && phase !== "rec") return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase === "prep" && secs >= task.prep) startRec();
    if (phase === "rec" && secs >= task.seconds + 30) stopRec();
  }, [secs, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const upload = async (blob, type) => {
    setPhase("busy");
    const fd = new FormData();
    fd.append("audio", blob, type.includes("mp4") ? "answer.mp4" : "answer.webm");
    fd.append("task_id", task.id);
    fd.append("duration", String((Date.now() - started.current) / 1000));
    if (task.id === "custom") {
      fd.append("exam", exam);
      fd.append("part", task.part);
      fd.append("prompt", task.prompt);
    }
    try {
      const { data } = await api.post("/exam/speak", fd);
      setResult(data);
      onDone(data);
    } catch (e) {
      toast.error(errMsg(e, "Could not evaluate your answer"));
    } finally {
      setPhase("idle");
    }
  };

  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const m = new MediaRecorder(stream);
      const chunks = [];
      m.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      m.onstop = () => { stream.getTracks().forEach((t) => t.stop()); upload(new Blob(chunks, { type: m.mimeType }), m.mimeType || ""); };
      mr.current = m;
      m.start();
      started.current = Date.now();
      setResult(null);
      setSecs(0);
      setPhase("rec");
    } catch {
      toast.error("Microphone access is needed to record.");
      setPhase("idle");
    }
  };
  const stopRec = () => { if (mr.current?.state === "recording") mr.current.stop(); };

  return (
    <div data-testid={`exam-task-${task.id}`}>
      <div className="flex items-start gap-3">
        <PlayButton text={task.prompt} accent={accent} size="sm" variant="outline" testId="exam-task-play-prompt-btn" />
        <p className="pt-1 font-serif text-xl leading-relaxed">{task.prompt}</p>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Speak for about {task.seconds >= 60 ? `${task.seconds / 60} min` : `${task.seconds}s`}{task.prep ? ` · ${task.prep}s to prepare` : ""}.</p>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        {phase === "idle" && (
          <>
            {task.prep > 0 && (
              <button data-testid="exam-prep-btn" onClick={() => { setSecs(0); setPhase("prep"); }} className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-5 py-3 font-semibold">
                <Timer size={16} /> Prepare {task.prep}s, then record
              </button>
            )}
            <button data-testid="exam-record-btn" onClick={startRec} className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-3 font-semibold text-background">
              <Mic size={17} /> Record answer
            </button>
          </>
        )}
        {phase === "prep" && <p data-testid="exam-prep-timer" className="font-mono text-lg">Prepare… {task.prep - secs}s <button onClick={startRec} className="ml-3 text-sm font-sans font-semibold text-primary underline">Start now</button></p>}
        {phase === "rec" && (
          <button data-testid="exam-stop-btn" onClick={stopRec} className="pulse-ring relative isolate inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-3 font-semibold text-red-500">
            <span className="flex items-center gap-2 text-white"><Square size={15} fill="currentColor" /> Stop · {secs}s</span>
          </button>
        )}
        {phase === "busy" && <p data-testid="exam-evaluating" className="flex items-center gap-2 text-muted-foreground"><Loader2 className="animate-spin" size={17} /> The examiner is scoring your answer… (~20s)</p>}
      </div>
      {result && <ExamFeedback r={result} exam={exam} />}
    </div>
  );
};
