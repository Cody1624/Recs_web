// Live map scores are used only while the richer shortlist endpoint is unavailable.
export function mapPool(rows, index) {
  return rows.map((r) => {
    const details = index[r.id]?.name === r.name ? index[r.id] : {};
    return {
      ...details,
      id: r.id,
      name: r.name,
      score: r.score,
      reviews: r.reviews,
      coords: [r.lat, r.lng],
    };
  });
}
// Ayala Triangle is the reference point until the visitor opts into location.
export const MAKATI = Object.freeze([14.5566, 121.0223]);
export function rankPlaces(pool, point, radiusMeters = 2000) {
  const candidates = [];
  for (const r of pool) {
    const [lat, lng] = r.coords || [];
    if (
      !r.name?.trim() ||
      !(lat > 14.25 && lat < 14.9 && lng > 120.8 && lng < 121.3) ||
      !(r.score >= 7 && r.score <= 10) ||
      !(r.reviews >= 3)
    )
      continue;
    let km = null;
    if (point) {
      const rad = Math.PI / 180;
      const h =
        Math.sin(((lat - point[0]) * rad) / 2) ** 2 +
        Math.cos(lat * rad) *
          Math.cos(point[0] * rad) *
          Math.sin(((lng - point[1]) * rad) / 2) ** 2;
      km = 12742 * Math.asin(Math.sqrt(h));
      if (
        !(km * 1000 <= Math.min(point === MAKATI ? 5000 : 2000, radiusMeters))
      )
        continue;
    }
    const count = r.diners || r.reviews;
    // Shrink low-volume ratings towards 7.5. Favor nearby options without rewarding proximity alone.
    const quality = (r.score * count + 7.5 * 15) / (count + 15);
    const rank =
      quality +
      Math.min(0.35, Math.log1p(count) * 0.07) +
      (r.recommendation ? 0.5 : 0) +
      (r.image ? 0.17 : 0) +
      (r.budget ? 0.08 : 0) -
      (km === null ? 0 : 0.7 * Math.log1p(km));
    candidates.push({ ...r, km, rank });
  }
  candidates.sort((a, b) => b.rank - a.rank || a.id - b.id);
  const matches = candidates;
  const groups = new Set(),
    first = [],
    rest = [];
  for (const r of matches) {
    const key = (r.brand || r.name).trim().toLowerCase();
    if (groups.has(key)) rest.push(r);
    else first.push(r);
    groups.add(key);
  }
  return {
    results: [...first, ...rest].slice(0, 12),
    // Keep the map bounded while the carousel draws from more distinct brands.
    featured: [
      ...first.filter((r) => r.image),
      ...first.filter((r) => !r.image),
    ].slice(0, 48),
    total: matches.length,
    nearby: Boolean(point),
  };
}

// Preserve the ranked pool and rotate only its presentation. Older impressions
// come back first when there aren't four unseen alternatives.
export function rotatePlaces(rows, recent = []) {
  if (rows.length < 2) return rows;
  const seen = new Map(recent.map((id, index) => [id, index + 1]));
  const ordered = [...rows].sort(
    (a, b) => (seen.get(a.id) || 0) - (seen.get(b.id) || 0),
  );
  // Vary cuisines inside each set without bringing back a recent pick early.
  const fresh = ordered.filter((r) => !seen.has(r.id));
  const limit = fresh.length >= 4 ? fresh.length : Math.min(ordered.length, 4);
  const cuisines = new Set();
  const lead = [];
  for (const r of ordered.slice(0, limit)) {
    const cuisine = r.cuisines?.[0];
    if (cuisine && cuisines.has(cuisine)) continue;
    lead.push(r);
    if (cuisine) cuisines.add(cuisine);
    if (lead.length === 4) break;
  }
  const mixed = [...lead, ...ordered.filter((r) => !lead.includes(r))];
  // A tiny pool still needs a different lead when all items were visible.
  if (mixed.length <= 4 && recent.length && mixed[0].id === recent[0])
    mixed.push(mixed.shift());
  return mixed;
}

export function recordHighlights(rows, recent = []) {
  const shown = rows.slice(0, 4).map((r) => r.id);
  return [...recent.filter((id) => !shown.includes(id)), ...shown].slice(-48);
}
