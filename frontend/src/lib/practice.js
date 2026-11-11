import { api } from "./api";

// Starts a background AI job and polls until it finishes (AI generation can take 30-90s)
export async function runJob(url, body, timeoutMs = 240000) {
  const { data } = await api.post(url, body);
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    await new Promise((r) => setTimeout(r, 2500));
    const { data: job } = await api.get(`/jobs/${data.job_id}`);
    if (job.status === "done") return job.result;
    if (job.status === "error") throw new Error(job.error || "Something went wrong");
  }
  throw new Error("This is taking too long. Please try again.");
}

export const clean = (s) => String(s || "").toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\b(a|an|the)\b/g, " ").replace(/\s+/g, " ").trim();

export function isCorrect(q, given) {
  if (!given) return false;
  if (q.type === "gap") return [q.answer, ...(q.accept || [])].some((a) => clean(a) === clean(given));
  const ans = /^[A-D]$/i.test(q.answer.trim()) ? q.options["ABCD".indexOf(q.answer.trim().toUpperCase())] : q.answer;
  return clean(ans) === clean(given);
}

// Returns [before, match, after] for the evidence quote inside text, or null
export function findEvidence(text, evidence) {
  if (!evidence) return null;
  const low = text.toLowerCase();
  let e = evidence.trim().replace(/^["“]|["”.]$/g, "");
  let i = low.indexOf(e.toLowerCase());
  if (i < 0) {
    e = e.split(/\s+/).slice(0, 6).join(" ");
    i = low.indexOf(e.toLowerCase());
    if (i < 0) return null;
    const end = text.indexOf(".", i + e.length);
    return [text.slice(0, i), text.slice(i, end > 0 ? end + 1 : i + e.length), text.slice(end > 0 ? end + 1 : i + e.length)];
  }
  return [text.slice(0, i), text.slice(i, i + e.length), text.slice(i + e.length)];
}
