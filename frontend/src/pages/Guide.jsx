import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, X } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Segment } from "@/components/PracticeSettings";
import { PlayButton } from "@/components/PlayButton";
import { Bi } from "./practice/Techniques";
import { STUDY_PLAN, VOCAB, SKILL_STEPS, SPEAK_PHRASES, SPEAK_TYPES, SPEAK_MISTAKES, EXAM_DAY } from "@/lib/guideData";

const EXAMS = [{ value: "ielts", label: "IELTS" }, { value: "toefl", label: "TOEFL" }, { value: "duolingo", label: "Duolingo" }];
const TABS = [["plan", "How to study"], ["vocab", "Vocabulary"], ["reading", "Reading"], ["listening", "Listening"], ["writing", "Writing"], ["speaking", "Speaking"], ["day", "Exam day"]];

const Steps = ({ items, testId }) => (
  <ol data-testid={testId} className="space-y-4">
    {items.map((s, i) => (
      <li key={i} className="flex gap-4">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground font-mono text-sm text-background">{i + 1}</span>
        <Bi en={s.en} km={s.km} />
      </li>
    ))}
  </ol>
);

const Card = ({ title, km, children, className = "" }) => (
  <section className={`rounded-3xl border border-border bg-white p-6 sm:p-8 ${className}`}>
    {title && <h2 className="font-serif text-2xl font-medium">{title}</h2>}
    {km && <p lang="km" className="font-khmer text-sm text-muted-foreground">{km}</p>}
    <div className={title ? "mt-5" : ""}>{children}</div>
  </section>
);

const Go = ({ to, children, testId }) => (
  <Link to={to} data-testid={testId} className="mt-6 inline-block rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">{children}</Link>
);

const List = ({ items, ok }) => (
  <ul className="space-y-3">
    {items.map((s, i) => (
      <li key={i} className="flex gap-3">{ok ? <Check size={18} className="mt-0.5 shrink-0 text-emerald-700" /> : <X size={18} className="mt-0.5 shrink-0 text-red-600" />}<Bi en={s.en} km={s.km} /></li>
    ))}
  </ul>
);

const Speaking = ({ exam }) => {
  const accent = exam === "ielts" ? "uk" : "us";
  return (
    <div className="space-y-6">
      <Card title="Step by step for each question type" km="ជំហានឆ្លើយម្ដងមួយៗ សម្រាប់ប្រភេទសំណួរនីមួយៗ">
        <div className="space-y-6">
          {SPEAK_TYPES[exam].map((t) => (
            <div key={t.name} data-testid="guide-speak-type" className="rounded-2xl bg-muted p-5">
              <p className="font-semibold">{t.name}</p>
              <div className="mt-4"><Steps items={t.steps} /></div>
              <p className="mt-4 rounded-xl bg-white p-3 font-serif italic">Example: {t.example}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Phrases to remember" km="ឃ្លាដែលត្រូវចាំ — ចុចដើម្បីស្ដាប់ ហើយនិយាយតាម">
        <div className="grid gap-4 sm:grid-cols-2">
          {SPEAK_PHRASES.map((g) => (
            <div key={g.group} className="rounded-2xl border border-border p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">{g.group} · <span lang="km" className="font-khmer normal-case">{g.km}</span></p>
              <ul className="mt-3 space-y-2">
                {g.items.map((p) => <li key={p} className="flex items-center gap-3"><PlayButton text={p.replace(/…/g, "")} accent={accent} size="sm" variant="outline" testId="guide-phrase-play-btn" /><span className="font-serif text-lg">{p}</span></li>)}
              </ul>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Mistakes to avoid" km="កំហុសដែលគួរជៀសវាង"><List items={SPEAK_MISTAKES} /></Card>
      <Go to="/practice?skill=speaking" testId="guide-go-speaking">Practise speaking now</Go>
    </div>
  );
};

export default function Guide() {
  const [exam, setExam] = useState(localStorage.getItem("exam") || "ielts");
  const pick = (v) => { setExam(v); localStorage.setItem("exam", v); };
  return (
    <div data-testid="guide-page" className="space-y-8">
      <div>
        <p className="eyebrow">Study guide</p>
        <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">How to study — and how to pass.</h1>
        <p lang="km" className="mt-4 max-w-2xl font-khmer leading-loose text-stone-600">របៀបរៀន និងរបៀបប្រឡង៖ ផែនការរៀនប្រចាំថ្ងៃ ការចាំពាក្យ បច្ចេកទេសសម្រាប់ជំនាញនីមួយៗ និង Speaking ម្ដងមួយជំហាន។</p>
        <div className="mt-6"><Segment testId="guide-exam" options={EXAMS} value={exam} onChange={pick} /></div>
      </div>
      <Tabs defaultValue="plan">
        <TabsList data-testid="guide-tabs" className="h-auto flex-wrap justify-start gap-1 rounded-3xl bg-white p-1">
          {TABS.map(([v, l]) => <TabsTrigger key={v} value={v} data-testid={`guide-tab-${v}`} className="rounded-full px-4 py-2">{l}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="plan" className="mt-6">
          <Card title="Your study routine" km="ទម្លាប់រៀនរបស់អ្នក"><Steps items={STUDY_PLAN} testId="guide-plan-steps" /><Go to="/practice?mode=exam" testId="guide-go-mock">Start with a test in Real exam mode</Go></Card>
        </TabsContent>
        <TabsContent value="vocab" className="mt-6 space-y-6">
          <Card title="Do I need to memorise words?" km="តើត្រូវចាំពាក្យទេ?" className="border-primary/30 bg-accent"><Bi en={VOCAB.answer.en} km={VOCAB.answer.km} /></Card>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Do" km="គួរធ្វើ"><List items={VOCAB.dos} ok /></Card>
            <Card title="Don't" km="មិនគួរធ្វើ"><List items={VOCAB.donts} /></Card>
          </div>
          <Go to="/library" testId="guide-go-library">Open the word library</Go>
        </TabsContent>
        {["reading", "listening", "writing"].map((s) => (
          <TabsContent key={s} value={s} className="mt-6">
            <Card title={`${s[0].toUpperCase() + s.slice(1)}: step by step in the exam`} km="ជំហានធ្វើក្នុងពេលប្រឡង">
              <Steps items={SKILL_STEPS[s]} testId={`guide-steps-${s}`} />
              <div className="flex flex-wrap gap-3"><Go to="/technique" testId={`guide-go-technique-${s}`}>Train each question type</Go><Go to={`/practice?skill=${s}`} testId={`guide-go-practice-${s}`}>Practise {s}</Go></div>
            </Card>
          </TabsContent>
        ))}
        <TabsContent value="speaking" className="mt-6"><Speaking exam={exam} /></TabsContent>
        <TabsContent value="day" className="mt-6">
          <Card title="On exam day" km="នៅថ្ងៃប្រឡង"><Steps items={EXAM_DAY} testId="guide-day-steps" /><Go to="/history" testId="guide-go-history">Check my score history</Go></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
