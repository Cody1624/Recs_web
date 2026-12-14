import { useCallback, useEffect, useMemo, useState } from 'react';
import { rotatePlaces, recordHighlights } from './ranking.js';

function loadHistory() {
  try {
    const saved = JSON.parse(globalThis.localStorage.getItem('recs:shown:v1'));
    return Array.isArray(saved)
      ? saved.filter(Number.isInteger).slice(-12)
      : [];
  } catch {
    return [];
  }
}

export function useRotation(pool) {
  const [recent, setRecent] = useState(loadHistory);
  const results = useMemo(
    () => pool && rotatePlaces(pool.results, recent),
    [pool, recent],
  );
  const next = useMemo(
    () => results && recordHighlights(results, recent),
    [results, recent],
  );
  useEffect(() => {
    if (!results?.length) return;
    try {
      globalThis.localStorage.setItem('recs:shown:v1', JSON.stringify(next));
    } catch {
      /* Private browsing still allows this session's manual rotation. */
    }
  }, [results, next]);
  return [
    useMemo(() => pool && { ...pool, results }, [pool, results]),
    useCallback(() => setRecent(next), [next]),
  ];
}
