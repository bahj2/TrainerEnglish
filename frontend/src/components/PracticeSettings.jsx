export const Segment = ({ options, value, onChange, testId }) => (
  <div data-testid={testId} className="inline-flex max-w-full flex-wrap rounded-3xl border border-border bg-white p-1">
    {options.map((o) => (
      <button
        key={o.value}
        type="button"
        data-testid={`${testId}-${o.value}`}
        onClick={() => onChange(o.value)}
        className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-200 ${
          value === o.value ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
);

export const ACCENTS = [
  { value: "us", label: "American" },
  { value: "uk", label: "British" },
];
export const SPEEDS = [
  { value: "slow", label: "Slow" },
  { value: "normal", label: "Normal" },
  { value: "fast", label: "Fast" },
];
export const SOURCES = [
  { value: "all", label: "All words" },
  { value: "mine", label: "My words" },
];

export const PracticeSettings = ({ accent, setAccent, speed, setSpeed, source, setSource, prefix = "settings" }) => (
  <div className="flex flex-wrap items-center gap-3">
    <Segment testId={`${prefix}-accent`} options={ACCENTS} value={accent} onChange={setAccent} />
    <Segment testId={`${prefix}-speed`} options={SPEEDS} value={speed} onChange={setSpeed} />
    {setSource && <Segment testId={`${prefix}-source`} options={SOURCES} value={source} onChange={setSource} />}
  </div>
);
