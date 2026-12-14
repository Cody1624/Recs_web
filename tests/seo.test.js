import { URL } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pageFor, render, sitemap } from '../seo.mjs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const url = (path) => new URL(path, 'https://recs.ph');
const branch = {
  slug: 'test',
  name: 'A & B',
  city: 'Makati',
  mall: 'Greenbelt',
  address: 'Makati',
  cuisines: ['Japanese'],
  budget: '200-500',
  coords: [14.5, 121],
};
test('restaurant HTML and structured data agree, without using the review quota', async () => {
  const p = await pageFor(
    url('/restaurant/test?utm_campaign=x'),
    async (key) => {
      assert.equal(key, '/api/public/reading/test/');
      return { branch, gallery: [{ caption: 'Maki' }] };
    },
  );
  const raw = render(html, p);
  assert(raw.includes('A &amp; B in Greenbelt, Makati'));
  assert(raw.includes('href="https://recs.ph/restaurant/test"'));
  assert(raw.includes('href="/?mall=Greenbelt"'));
  assert(raw.includes('Maki'));
  assert(raw.includes('"@type":"Restaurant"'));
  assert(!raw.includes('aggregateRating'));
});
test('aliases resolve to the primary and unknown pages are missing', async () => {
  assert.equal(
    (
      await pageFor(url('/restaurant/old'), async () => ({
        canonical_slug: 'test',
      }))
    ).redirect,
    '/restaurant/test',
  );
  assert.equal((await pageFor(url('/missing'))).status, 404);
});
test('private routes and unbounded searches stay out of search', async () => {
  for (const path of [
    '/articles/manage',
    '/profile/guest',
    '/?q=ramen',
    '/?city=Makati&mall=Greenbelt',
    '/articles?search=udon',
  ]) {
    assert((await pageFor(url(path))).noindex);
  }
});
test('tracking parameters do not fork a dining guide', async () => {
  const p = await pageFor(
    url('/?mall=Greenbelt&utm_source=chat'),
    async (key) => {
      assert.equal(key, '/api/discovery/?sort=discovery&mall=Greenbelt');
      return {
        facets: { mall: { Greenbelt: 2 } },
        results: [branch],
        total: 2,
      };
    },
  );
  assert.equal(p.path, '/?mall=Greenbelt');
  assert.equal(p.title, 'Where to eat in Greenbelt');
});
test('article text and initial data cannot insert executable markup', async () => {
  const bad = '</script><script>alert(1)</script>';
  const p = await pageFor(url('/articles/test'), async () => ({
    title: bad,
    content: '<p>Dinner</p>' + bad,
    author: 'Recs Team',
  }));
  const raw = render(html, p, { content: bad });
  assert(!raw.includes(bad));
  assert(raw.includes('<p>Dinner</p>'));
  assert(raw.includes('"@type":"Organization","name":"Recs Team"'));
});
test('sitemap deduplicates slugs, encodes filter values and paginates stories', async () => {
  const xml = await sitemap(async (key) => {
    if (key.includes('discovery')) return { facets: { brand: { 'A & B': 2 } } };
    if (key.includes('articles'))
      return { count: 2, results: [{ slug: 'story-' + key.slice(-1) }] };
    if (key.includes('shortlist')) return { results: [branch, branch] };
    return { results: [] };
  });
  assert(xml.includes('brand=A+%26+B'));
  assert(xml.includes('/articles/story-2'));
  assert.equal(xml.split('/restaurant/test<').length, 2);
});
