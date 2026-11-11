import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const SKILLS = [
  { key: "full", label: "Full mock", color: "#1C1917" },
  { key: "reading", label: "Reading", color: "#C2593A" },
  { key: "listening", label: "Listening", color: "#2F6F5E" },
  { key: "writing", label: "Writing", color: "#B7862B" },
  { key: "speaking", label: "Speaking", color: "#4F5D95" },
];
const DOMAIN = { ielts: [0, 9], toefl: [30, 120], duolingo: [10, 160] };

export const ScoreChart = ({ items, exam }) => {
  const rows = items.filter((h) => h.score !== null && h.score !== undefined)
    .map((h, i) => ({ n: i + 1, date: new Date(h.created_at).toLocaleDateString(), ...Object.fromEntries(SKILLS.map((s) => [s.key, s.key === h.skill ? Number(h.score) : null])) }));
  const used = SKILLS.filter((s) => rows.some((r) => r[s.key] !== null));
  if (rows.length < 2) {
    return <p data-testid="history-chart-empty" className="rounded-2xl bg-muted p-6 text-sm text-muted-foreground">Finish at least two real-exam-mode tests to see your progress line. <span lang="km" className="font-khmer">ធ្វើតេស្តយ៉ាងតិច ២ ដង ដើម្បីឃើញក្រាហ្វ។</span></p>;
  }
  return (
    <div data-testid="history-chart" className="h-72 w-full">
      <ResponsiveContainer>
        <LineChart data={rows} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#E7E5E4" strokeDasharray="3 3" />
          <XAxis dataKey="n" tick={{ fontSize: 12 }} />
          <YAxis domain={DOMAIN[exam]} tick={{ fontSize: 12 }} />
          <Tooltip labelFormatter={(n) => `Attempt ${n} · ${rows[n - 1]?.date}`} />
          <Legend />
          {used.map((s) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={s.key === "full" ? 3 : 2} dot={{ r: 4 }} connectNulls />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
