export const facets = ['city', 'area', 'mall', 'cuisine', 'budget', 'brand'];
export const guidePath = (field, value) =>
  '/?' + new URLSearchParams({ [field]: value });
export function guideTitle(field, value) {
  if (field === 'brand') return value + ' branches in Metro Manila';
  if (field === 'cuisine') return value + ' restaurants in Metro Manila';
  if (field === 'budget')
    return 'Where to eat for ' + budget(value) + ' in Metro Manila';
  return 'Where to eat in ' + value;
}
export function budget(value) {
  return value === '<200' ? 'under ₱200' : '₱' + value.replace('-', '–');
}
export function filteredTitle(params) {
  const field = facets.find((k) => params.get(k));
  return field
    ? guideTitle(field, params.get(field))
    : 'Where to eat in Metro Manila';
}
export function cleanParams(params) {
  for (const key of [...params.keys()]) {
    if (
      /^(utm_.*|gclid|fbclid|msclkid)$/i.test(key) ||
      !params.get(key)?.trim()
    )
      params.delete(key);
  }
  return params;
}
export const popular = [
  ['mall', 'Greenbelt'],
  ['mall', 'Glorietta'],
  ['mall', 'Power Plant Mall'],
  ['area', 'BGC'],
  ['city', 'Makati'],
  ['city', 'Quezon City'],
  ['city', 'Manila'],
  ['area', 'Binondo'],
  ['cuisine', 'Japanese'],
  ['cuisine', 'Filipino'],
  ['budget', '<200'],
  ['budget', '200-500'],
];

// A concise comparison of the same results shown below the map.
export function comparison(field, rows) {
  if (!['city', 'mall', 'area', 'cuisine', 'budget'].includes(field)) return '';
  const examples = [],
    seen = new Set();
  for (const r of rows) {
    const cuisine = r.cuisines?.[0];
    const label = field === 'cuisine' ? r.mall || r.area || r.city : cuisine;
    if (!label || !r.budget || seen.has(label) || !r.name) continue;
    seen.add(label);
    examples.push(r.name + ' (' + label + ', ' + budget(r.budget) + ')');
    if (examples.length === 3) break;
  }
  return examples.length >= 2
    ? 'Compare ' +
        examples.slice(0, -1).join(', ') +
        ' and ' +
        examples.at(-1) +
        '. Prices are estimates per person.'
    : '';
}
