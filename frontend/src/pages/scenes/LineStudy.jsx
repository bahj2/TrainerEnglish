import { useState } from "react";
import { PlayButton } from "@/components/PlayButton";
import { Recorder } from "@/components/Recorder";
import { Segment } from "@/components/PracticeSettings";
import { Analysis } from "./Analysis";
import { TypeIt } from "./TypeIt";

const TABS = [
  { value: "analysis", label: "Breakdown" },
  { value: "type", label: "Type it" },
  { value: "say", label: "Say it" },
];

// Full study of one line: breakdown (thought groups, stress, reductions, Khmer notes), dictation, shadowing
export const LineStudy = ({ text, accent, speed, speaker = "a", testId = "line-study" }) => {
  const [tab, setTab] = useState("analysis");
  return (
    <div data-testid={testId}>
      <div className="flex flex-wrap items-center gap-3">
        <PlayButton text={text} accent={accent} speed={speed} speaker={speaker} size="md" testId={`${testId}-play-btn`} />
        <Segment testId={`${testId}-tab`} options={TABS} value={tab} onChange={setTab} />
      </div>
      <div className="mt-5">
        {tab === "analysis" && <Analysis text={text} accent={accent} speed={speed} speaker={speaker} />}
        {tab === "type" && <TypeIt text={text} />}
        {tab === "say" && <Recorder target={text} testId={`${testId}-record`} hint="Shadow the line: play it, then say it with the same rhythm." />}
      </div>
    </div>
  );
};
