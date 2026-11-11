import { useRef, useState } from "react";
import { Mic, Square, Loader2, Headphones } from "lucide-react";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { playRecording } from "@/lib/audio";

const Wave = () => (
  <div className="flex h-8 items-center gap-1" aria-hidden>
    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
      <span key={i} className="wave-bar w-1 rounded-full bg-red-500" style={{ height: 28, animationDelay: `${i * 0.11}s` }} />
    ))}
  </div>
);

export const ScoreResult = ({ result, testId }) => (
  <div data-testid={`${testId}-result`} className="rise mt-5 rounded-2xl border border-border bg-white p-5">
    <div className="flex items-baseline gap-3">
      <span data-testid={`${testId}-score`} className={`font-serif text-5xl ${result.score >= 80 ? "text-emerald-700" : result.score >= 50 ? "text-amber-600" : "text-red-600"}`}>
        {result.score}
      </span>
      <span className="text-sm text-muted-foreground">/ 100 match</span>
    </div>
    <div className="mt-3 flex flex-wrap gap-1.5">
      {result.words.map((w, i) => (
        <span key={i} className={`rounded-md px-2 py-0.5 text-sm font-medium ${w.matched ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700 line-through decoration-red-300"}`}>
          {w.word}
        </span>
      ))}
    </div>
    <p className="mt-3 text-sm text-muted-foreground">
      We heard: <span data-testid={`${testId}-heard`} className="italic text-foreground">“{result.heard || "…"}”</span>
    </p>
  </div>
);

export const Recorder = ({ target, testId = "record", hint, onResult }) => {
  const [rec, setRec] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [myUrl, setMyUrl] = useState(null);
  const mr = useRef(null);

  const upload = async (blob, type) => {
    setBusy(true);
    const fd = new FormData();
    fd.append("audio", blob, type.includes("mp4") ? "rec.mp4" : "rec.webm");
    fd.append("target", target);
    try {
      const { data } = await api.post("/score", fd);
      setResult(data);
      onResult?.(data);
    } catch (e) {
      toast.error(errMsg(e, "Could not score your recording"));
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const m = new MediaRecorder(stream);
      const chunks = [];
      m.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      m.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: m.mimeType });
        setMyUrl(URL.createObjectURL(blob));
        upload(blob, m.mimeType || "");
      };
      mr.current = m;
      m.start();
      setResult(null);
      setRec(true);
    } catch {
      toast.error("Microphone access is needed to record.");
    }
  };

  const stop = () => {
    mr.current?.stop();
    setRec(false);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          data-testid={`${testId}-mic-btn`}
          onClick={rec ? stop : start}
          disabled={busy}
          className={`relative isolate flex h-16 w-16 items-center justify-center rounded-full transition-[transform,background-color] duration-200 hover:scale-105 active:scale-95 disabled:opacity-60 ${
            rec ? "pulse-ring bg-red-600 text-red-500" : "bg-foreground text-background"
          }`}
          aria-label={rec ? "Stop recording" : "Start recording"}
        >
          <span className="text-white">{busy ? <Loader2 className="animate-spin" /> : rec ? <Square size={20} fill="currentColor" /> : <Mic size={24} />}</span>
        </button>
        <div className="min-w-0 flex-1">
          {rec ? <Wave /> : (
            <p className="text-sm text-muted-foreground">
              {busy ? "Listening to your recording…" : hint || "Tap the mic, speak, then tap again to stop."}
            </p>
          )}
        </div>
        {myUrl && !rec && (
          <button data-testid={`${testId}-play-mine-btn`} onClick={() => playRecording(myUrl)} className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-sm font-medium hover:bg-muted">
            <Headphones size={16} /> My recording
          </button>
        )}
      </div>
      {result && <ScoreResult result={result} testId={testId} />}
    </div>
  );
};
