/* global localStorage */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { rotatePlaces, recordHighlights } from './ranking.js';

function history(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && Date.now() - saved.at < 86400000 && Array.isArray(saved.ids))
      return saved.ids.filter(Number.isInteger).slice(-48);
  } catch {
    /* Storage may be unavailable. */
  }
  return [];
}
function remember(key, ids) {
  try {
    localStorage.setItem(key, JSON.stringify({ ids, at: Date.now() }));
  } catch {
    /* Keep rotation available in memory. */
  }
}

export function useRotation(pool) {
  const [recent, setRecent] = useState(() => history('recs:featured:v2'));
  const [previous] = useState(() => history('recs:map:v2'));
  const choices = pool?.featured ?? pool?.results;
  const map = useMemo(() => {
    if (!pool) return null;
    const rows = rotatePlaces(choices, previous);
    const unique = new Map(
      [...rows, ...pool.results].map((row) => [row.id, row]),
    );
    return { ...pool, results: [...unique.values()].slice(0, 12) };
  }, [pool, choices, previous]);
  useEffect(() => {
    if (!map?.results.length || !map.nearby) return;
    const ids = map.results.map((r) => r.id);
    remember(
      'recs:map:v2',
      [...previous.filter((i) => !ids.includes(i)), ...ids].slice(-24),
    );
  }, [map, previous]);
  const results = useMemo(
    () => choices && rotatePlaces(choices, recent),
    [choices, recent],
  );
  const next = useMemo(
    () => results && recordHighlights(results, recent),
    [results, recent],
  );
  useEffect(() => {
    if (results?.length) remember('recs:featured:v2', next);
  }, [results, next]);
  return [
    useMemo(() => pool && { ...pool, results }, [pool, results]),
    useCallback(() => setRecent(next), [next]),
    map,
  ];
}
