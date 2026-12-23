// A tied time means a tie at the same displayed whole second.
export function rankTeams({ teams, started }) {
  const elapsed = (t) => (t.finished ? Math.floor((t.finished - started) / 1000) : Infinity);
  let rank = 0;
  return teams
    .filter((t) => t.name)
    .sort((a, b) => b.score - a.score || elapsed(a) - elapsed(b) || a.seat - b.seat)
    .map((t, i, sorted) => {
      const last = sorted[i - 1];
      if (!last || t.score !== last.score || elapsed(t) !== elapsed(last)) rank = i + 1;
      return { ...t, rank };
    });
}

// Convert a game score (up to 60) to 2-6 class points. Two is for taking part,
// and any score above zero earns at least three.
export function finalPoints(score) {
  if (score <= 0) return 2;
  return 3 + [23, 38, 53].filter((cutoff) => score >= cutoff).length;
}
