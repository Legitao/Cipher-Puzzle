// A tied time means a tie at the same displayed whole second.
const seconds = (finished, started) =>
  finished ? Math.floor((finished - started) / 1000) : Infinity;

// The first team to solve all six puzzles. Teams tied on time share it.
export const finishedFirst = (finished, earliest, started) =>
  !!finished && seconds(finished, started) === seconds(earliest, started);

export function rankTeams({ teams, started }) {
  const elapsed = (t) => seconds(t.finished, started);
  const earliest = Math.min(...teams.filter((t) => t.finished).map((t) => t.finished));
  let rank = 0;
  return teams
    .filter((t) => t.name)
    .sort((a, b) => b.score - a.score || elapsed(a) - elapsed(b) || a.seat - b.seat)
    .map((t, i, sorted) => {
      const last = sorted[i - 1];
      if (!last || t.score !== last.score || elapsed(t) !== elapsed(last)) rank = i + 1;
      return { ...t, rank, first: finishedFirst(t.finished, earliest, started) };
    });
}

// Convert a game score (up to 60) to 1-5 class points. One is for taking part,
// and any score above zero earns at least two. Finishing first adds a bonus point.
export function finalPoints(score, first = false) {
  const points = score <= 0 ? 1 : 2 + [23, 38, 53].filter((cutoff) => score >= cutoff).length;
  return points + (first ? 1 : 0);
}
