export function sentiment(votes) {
  const counts = [1, 2, 3].map((id) => Number(votes?.[id]) || 0);
  const total = counts.reduce((sum, n) => sum + n, 0);
  return {
    counts,
    total,
    percent: total ? Math.round((100 * counts[0]) / total) : null,
  };
}

export function tone(percent) {
  if (percent == null) return 'neutral';
  return percent >= 75 ? 'positive' : percent >= 50 ? 'mixed' : 'negative';
}
