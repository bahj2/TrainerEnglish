import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ClipboardCheck } from "lucide-react";
import { Segment } from "@/components/PracticeSettings";
import { PracticeRunner } from "./practice/PracticeRunner";
import { MockTest } from "./practice/MockTest";

const EXAMS = [
  { value: "ielts", label: "IELTS" },
  { value: "toefl", label: "TOEFL" },
  { value: "duolingo", label: "Duolingo" },
];
const SKILLS = [
  { value: "reading", label: "Reading" },
  { value: "listening", label: "Listening" },
  { value: "writing", label: "Writing" },
  { value: "speaking", label: "Speaking" },
];

export default function Practice() {
  const [params] = useSearchParams();
  const [exam, setExam] = useState(localStorage.getItem("exam") || "ielts");
  const [skill, setSkill] = useState(params.get("skill") || "reading");
  const [topic, setTopic] = useState("");
  const [mock, setMock] = useState(false);
  const [mode, setMode] = useState(params.get("mode") === "exam" ? "exam" : "train");

  const pickExam = (v) => { setExam(v); localStorage.setItem("exam", v); };

  return (
    <div data-testid="practice-page" className="space-y-8">
      <div>
        <p className="eyebrow">Practice & mock tests</p>
        <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">Train like the real test.</h1>
        <p className="mt-4 max-w-2xl text-stone-600">Fresh AI-written sets in the official format for every skill. Training mode teaches the technique and gives a hint for every question; Real exam mode is timed with no help. Both show exactly where each answer is after you submit.</p>
        <p lang="km" className="mt-2 max-w-2xl font-khmer text-sm leading-loose text-muted-foreground">លំហាត់ថ្មីៗតាមទម្រង់ប្រឡងពិត៖ ពន្យល់បច្ចេកទេស ផ្តល់គន្លឹះសម្រាប់សំណួរនីមួយៗ និងចង្អុលបង្ហាញកន្លែងដែលមានចម្លើយក្នុងអត្ថបទ។</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Segment testId="practice-exam" options={EXAMS} value={exam} onChange={pickExam} />
          {!mock && (
            <button data-testid="mock-start-btn" onClick={() => setMock(true)} className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background">
              <ClipboardCheck size={16} /> Full mock test (4 sections)
            </button>
          )}
          <Link to="/history" data-testid="practice-history-link" className="rounded-full border border-border bg-white px-5 py-2.5 text-sm font-semibold">My score history</Link>
          <Link to="/guide" data-testid="practice-guide-link" className="rounded-full border border-border bg-white px-5 py-2.5 text-sm font-semibold">Study guide</Link>
        </div>
      </div>
      {mock ? (
        <MockTest key={exam} exam={exam} onExit={() => setMock(false)} />
      ) : (
        <section className="rounded-3xl border border-border bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <Segment testId="practice-skill" options={SKILLS} value={skill} onChange={setSkill} />
            <Segment testId="practice-mode" options={[{ value: "train", label: "Training mode" }, { value: "exam", label: "Real exam mode" }]} value={mode} onChange={setMode} />
            <input data-testid="practice-topic-input" value={topic} maxLength={80} onChange={(e) => setTopic(e.target.value)} placeholder="Topic (optional), e.g. climate"
              className="h-10 rounded-full border border-border bg-white px-4 text-sm outline-none focus:border-primary" />
          </div>
          <div className="mt-6">
            {mode === "exam" && <p data-testid="exam-mode-note" className="mb-4 rounded-xl bg-muted p-3 text-sm">Real exam mode: timed, no techniques or hints. Explanations and the answer locations appear after you submit. <span lang="km" className="font-khmer">ដូចប្រឡងពិត៖ មានកំណត់ពេល គ្មានគន្លឹះ។</span></p>}
            <PracticeRunner key={`${exam}-${skill}`} exam={exam} skill={skill} topic={topic} examMode={mode === "exam"} />
          </div>
        </section>
      )}
    </div>
  );
}
