export const normWords = (s) =>
  (s.toLowerCase().replace(/’/g, "'").match(/[a-z0-9']+/g) || []);

// LCS-based word match: returns target words flagged ok/missed and a 0-100 score
export function compareWords(target, typed) {
  const t = normWords(target);
  const u = normWords(typed);
  const dp = Array.from({ length: t.length + 1 }, () => Array(u.length + 1).fill(0));
  for (let i = t.length - 1; i >= 0; i--)
    for (let j = u.length - 1; j >= 0; j--)
      dp[i][j] = t[i] === u[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ok = Array(t.length).fill(false);
  let i = 0, j = 0;
  while (i < t.length && j < u.length) {
    if (t[i] === u[j]) { ok[i] = true; i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  const matched = ok.filter(Boolean).length;
  const extra = Math.max(0, u.length - matched);
  const score = t.length ? Math.round((100 * matched) / (t.length + extra)) : 0;
  return { words: t.map((w, k) => ({ word: w, ok: ok[k] })), score };
}
