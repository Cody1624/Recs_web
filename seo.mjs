import {
  budget,
  comparison,
  cleanParams,
  facets,
  guidePath,
  guideTitle,
  popular,
} from './src/mobile/search.mjs';
import { rankPlaces, MAKATI } from './src/mobile/ranking.js';

const origin = 'https://recs.ph';
const org = {
  '@type': 'Organization',
  '@id': origin + '/#organization',
  name: 'Recs',
  url: origin + '/',
};
const web = {
  '@type': 'WebSite',
  '@id': origin + '/#website',
  name: 'Recs',
  url: origin + '/',
  publisher: org,
};
const esc = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  );
const text = (x) =>
  String(x || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const cut = (s) =>
  s.length > 158 ? s.slice(0, 155).replace(/\s+\S*$/, '') + '…' : s;
const anchor = (path, label) =>
  '<a href="' + esc(path) + '">' + esc(label) + '</a>';
const links = (items) =>
  items.map(([path, label]) => anchor(path, label)).join(' · ');
const spot = (r) => '/restaurant/' + encodeURIComponent(r.slug);
const stories = (rows) =>
  links(
    (rows || []).map((r) => [
      '/articles/' + encodeURIComponent(r.slug),
      r.title,
    ]),
  );
const guides = (rows) =>
  links(
    (rows || []).map((r) => ['/guides/' + encodeURIComponent(r.slug), r.name]),
  );
const list = (rows) =>
  '<ol>' +
  rows
    .map(
      (r) =>
        '<li>' +
        anchor(spot(r), r.name) +
        ' — ' +
        esc(
          [
            r.mall || r.area || r.city,
            ...(r.cuisines || []),
            r.budget && budget(r.budget),
            r.recommendation || r.order,
          ]
            .filter(Boolean)
            .join(' · '),
        ) +
        '</li>',
    )
    .join('') +
  '</ol>';
const items = (rows) => ({
  '@type': 'ItemList',
  itemListElement: rows.map((r, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: r.name,
    url: origin + spot(r),
  })),
});
const missing = () => ({
  status: 404,
  noindex: true,
  title: 'Page unavailable',
  description: 'Find another restaurant or dining guide in Metro Manila.',
});
const basic = {
  '/download': [
    'Download Recs',
    'Get Recs for iOS or Android to save restaurants and follow your friends’ food recommendations.',
  ],
  '/about': [
    'About Recs',
    'Discover Recs and the people behind its restaurant recommendations.',
  ],
  '/app-privacy-policy': ['Privacy policy', 'How Recs handles personal data.'],
  '/terms-of-service': ['Terms of service', 'Terms for using Recs.'],
};
export async function pageFor(url, api) {
  const path = url.pathname;
  const params = cleanParams(new URLSearchParams(url.search));
  const route = path.match(
    /^\/(restaurant|guides|articles)\/([a-zA-Z0-9_-]+)$/,
  );
  if (
    path === '/articles/manage' ||
    /^\/(admin|preview|profile|restaurant$)(\/|$)/.test(path)
  )
    return {
      noindex: true,
      title: 'Recs',
      description: 'Recs account and tools.',
    };
  if (basic[path])
    return { path, title: basic[path][0], description: basic[path][1] };
  if (route) {
    const [, type, slug] = route;
    if (type === 'restaurant') {
      const reading = await api('/api/public/reading/' + slug + '/', 0).catch(
        (e) => {
          if (e.status === 404) return {};
          throw e;
        },
      );
      if (reading.canonical_slug)
        return { redirect: spot({ slug: reading.canonical_slug }) };
      const r = reading.branch;
      if (!r) {
        const summary = await api('/api/public/restaurants/' + slug + '/');
        return {
          path,
          noindex: true,
          title: summary.restaurant_name,
          description: summary.address,
        };
      }
      const facts = [
        r.cuisines?.join(', '),
        r.budget && budget(r.budget) + ' per person',
      ];
      const title =
        r.name + ' in ' + [r.mall || r.area, r.city].filter(Boolean).join(', ');
      const description = cut(
        [title, ...facts, r.address].filter(Boolean).join(' · '),
      );
      const nav = ['mall', 'area', 'city', 'brand']
        .filter((k) => r[k])
        .map((k) => [guidePath(k, r[k]), guideTitle(k, r[k])]);
      const dishes = [
        ...new Set(
          (reading.gallery || [])
            .map((i) => i.dish || i.caption)
            .filter((x) => x && x.length <= 40),
        ),
      ].slice(0, 12);
      const image = r.image || reading.gallery?.[0]?.url;
      return {
        path,
        title,
        description,
        image,
        parent: ['/guides', 'Dining guides'],
        body:
          '<p>' +
          esc(r.address) +
          '</p><p>' +
          esc(r.recommendation || r.order) +
          '</p>' +
          (dishes.length
            ? '<h2>From diner photos</h2><p>' + esc(dishes.join(' · ')) + '</p>'
            : '') +
          '<p>' +
          links(nav) +
          '</p>' +
          (reading.locations?.length
            ? '<h2>Locations</h2>' + list(reading.locations)
            : '') +
          guides(reading.guides) +
          stories(reading.stories),
        entity: {
          '@type': 'Restaurant',
          name: r.name,
          url: origin + path,
          image,
          address: r.address
            ? {
                '@type': 'PostalAddress',
                streetAddress: r.address,
                addressLocality: r.city,
                addressCountry: 'PH',
              }
            : undefined,
          servesCuisine: r.cuisines?.length ? r.cuisines : undefined,
          priceRange: r.budget ? budget(r.budget) : undefined,
          geo: r.coords
            ? {
                '@type': 'GeoCoordinates',
                latitude: r.coords[0],
                longitude: r.coords[1],
              }
            : undefined,
        },
      };
    }
    if (type === 'articles') {
      const a = await api('/api/articles/' + slug + '/');
      const content = a.content
        .split(/<\/(?:p|h[1-6]|li|blockquote)>/i)
        .map(text)
        .filter(Boolean);
      return {
        path,
        title: a.title,
        description: cut(text(a.content)),
        image: a.image,
        parent: ['/articles', 'Stories'],
        intro: false,
        body:
          '<p>By ' +
          esc(a.author) +
          ' · ' +
          esc(a.created_at?.slice(0, 10)) +
          '</p>' +
          content.map((p) => '<p>' + esc(p) + '</p>').join('') +
          (a.restaurant?.slug
            ? anchor(spot(a.restaurant), a.restaurant.name)
            : '') +
          '<p>' +
          stories(a.recent_posts?.slice(0, 3)) +
          '</p>',
        entity: {
          '@type': 'Article',
          headline: a.title,
          image: a.image || undefined,
          datePublished: a.created_at,
          dateModified: a.updated_at || undefined,
          author: {
            '@type': a.author === 'Recs Team' ? 'Organization' : 'Person',
            name: a.author,
          },
          publisher: org,
          mainEntityOfPage: origin + path,
        },
      };
    }
    const g = await api('/api/public/guides/' + slug + '/', 0);
    return {
      path,
      title: g.name,
      description:
        g.total + ' restaurant picks from ' + (g.byline || 'Recs') + '.',
      body: '<p>' + esc(g.disclosure) + '</p>' + list(g.results),
      entity: items(g.results),
      parent: ['/guides', 'Dining guides'],
    };
  }
  if (path === '/articles') {
    if ([...params.keys()].some((k) => k !== 'page'))
      return { noindex: true, title: 'Search food stories' };
    const page = Number(params.get('page') || 1);
    if (!Number.isSafeInteger(page) || page < 1) return missing();
    const data = await api('/api/articles/?page=' + page);
    return {
      path: page === 1 ? path : path + '?page=' + page,
      title: 'Metro Manila food stories' + (page > 1 ? ' · Page ' + page : ''),
      description:
        'Read about restaurant openings, dishes to try and where to eat around Metro Manila.',
      body:
        stories(data.results) +
        (data.next
          ? '<p>' +
            anchor('/articles?page=' + (page + 1), 'Next stories') +
            '</p>'
          : ''),
    };
  }
  if (path === '/guides') {
    const [catalog, published] = await Promise.all([
      api('/api/discovery/'),
      api('/api/public/guides/', 0),
    ]);
    return {
      path,
      title: 'Metro Manila dining guides',
      description:
        'Find restaurants by mall, neighborhood, city, cuisine, brand or budget in Metro Manila.',
      body:
        guides(published.results) +
        facets
          .map(
            (k) =>
              '<h2>' +
              esc(
                {
                  city: 'Cities',
                  mall: 'Malls',
                  area: 'Neighborhoods',
                  brand: 'Brands',
                  budget: 'Budgets',
                  cuisine: 'Cuisines',
                }[k],
              ) +
              '</h2>' +
              links(
                Object.keys(catalog.facets[k] || {}).map((v) => [
                  guidePath(k, v),
                  k === 'budget' ? budget(v) : v,
                ]),
              ),
          )
          .join(''),
    };
  }
  if (path !== '/') return missing();
  if (!params.size) {
    const [pool, articles] = await Promise.all([
      api('/api/public/shortlist/'),
      api('/api/articles/?page=1'),
    ]);
    const rows = rankPlaces(pool.results, MAKATI, 5000).results;
    return {
      path,
      title: 'Where to eat in Metro Manila',
      description:
        'Explore restaurants by mall, city and budget with Recs. Compare diner recommendations, dish photos and prices, starting near Ayala Triangle in Makati.',
      body:
        '<h2>Diner favorites near Ayala Triangle, Makati</h2>' +
        list(rows) +
        '<h2>Explore Metro Manila</h2>' +
        links(popular.map(([k, v]) => [guidePath(k, v), guideTitle(k, v)])) +
        '<h2>Latest stories</h2>' +
        stories(articles.results.slice(0, 5)),
      entity: items(rows),
    };
  }
  const [[k, v]] = params;
  if (params.size !== 1 || !facets.includes(k) || v.length > 80)
    return {
      noindex: true,
      title: 'Restaurant search',
      description: 'Browse restaurants in Metro Manila.',
    };
  const data = await api('/api/discovery/?sort=discovery&' + params);
  if (!data.results.length)
    return { noindex: true, title: 'No matching restaurants' };
  const canonical = Object.keys(data.facets[k] || {}).find(
    (x) => x.toLowerCase() === v.toLowerCase(),
  );
  if (!canonical) return { noindex: true, title: 'Restaurant search' };
  const city = k === 'mall' && data.mall_locations?.[canonical]?.city;
  const title = guideTitle(k, canonical) + (city ? ', ' + city : '');
  return {
    path: guidePath(k, canonical),
    title,
    parent: ['/guides', 'Dining guides'],
    description: cut(
      title +
        ' · ' +
        data.total +
        ' listings. Explore ' +
        data.results
          .slice(0, 3)
          .map((r) => r.name)
          .join(', ') +
        '. Compare prices, photos and diner feedback.',
    ),
    body:
      '<p>' + esc(comparison(k, data.results)) + '</p>' + list(data.results),
    entity: items(data.results),
    image: data.results.find((x) => x.image)?.image,
  };
}

export function render(html, page, initial = {}) {
  const canonical = page.path && origin + page.path;
  const title = page.title + ' | Recs',
    description = page.description || 'Metro Manila dining guides from Recs.';
  const image = page.image || origin + '/social-card.jpg';
  const graph = [web];
  if (page.entity) graph.push(page.entity);
  if (page.parent && canonical)
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        ['/', 'Recs'],
        page.parent,
        [page.path, page.title],
      ].map(([link, name], i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name,
        item: origin + link,
      })),
    });
  const tags = {
    description: description,
    'og:title': title,
    'og:description': description,
    'og:image': image,
    'og:type': page.entity?.['@type'] === 'Article' ? 'article' : 'website',
    'og:url': canonical,
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': image,
    robots: page.noindex
      ? 'noindex,follow'
      : 'index,follow,max-image-preview:large',
  };
  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  }).replaceAll('<', '\\u003c');
  const content =
    '<div id="root"><div style="font:16px/1.6 system-ui;max-width:70ch;margin:auto;padding:18px"><nav>' +
    links([
      ['/', 'Recs'],
      ['/guides', 'Dining guides'],
      ['/articles', 'Stories'],
    ]) +
    '</nav><main><h1>' +
    esc(page.title) +
    '</h1>' +
    (page.intro === false ? '' : '<p>' + esc(description) + '</p>') +
    (page.body || '') +
    '</main></div></div>';
  const seed = JSON.stringify(initial).replaceAll('<', '\\u003c');
  return html
    .replace(
      '</head>',
      () =>
        '<script id="recs-data" type="application/json">' +
        seed +
        '</script></head>',
    )
    .replace(/<title>.*?<\/title>/s, () => '<title>' + esc(title) + '</title>')
    .replace(/<meta (?:name|property)="([^"]+)"[^>]*>/g, (tag, name) =>
      Object.hasOwn(tags, name)
        ? tags[name]
          ? tag.replace(
              /content="[^"]*"/,
              () => 'content="' + esc(tags[name]) + '"',
            )
          : ''
        : tag,
    )
    .replace(/<link rel="canonical"[^>]*>/, () =>
      canonical ? '<link rel="canonical" href="' + esc(canonical) + '" />' : '',
    )
    .replace(
      /<script type="application\/ld\+json">.*?<\/script>/s,
      () => '<script type="application/ld+json">' + json + '</script>',
    )
    .replace('<div id="root"></div>', () => content);
}

export async function sitemap(api) {
  const urls = new Set(['/', ...Object.keys(basic), '/articles', '/guides']);
  const [data, pool, published] = await Promise.all([
    api('/api/discovery/'),
    api('/api/public/shortlist/?nearby=1'),
    api('/api/public/guides/', 0),
  ]);
  for (const key of facets)
    for (const value of Object.keys(data.facets[key] || {}))
      urls.add(guidePath(key, value));
  for (const r of pool.results)
    if (r.slug && r.name && r.address) urls.add(spot(r));
  for (const g of published.results)
    urls.add('/guides/' + encodeURIComponent(g.slug));
  const articles = (page) => api('/api/articles/?page=' + page, 3600000);
  const first = await articles(1);
  const collect = (a) =>
    a.results.forEach((article) =>
      urls.add('/articles/' + encodeURIComponent(article.slug)),
    );
  collect(first);
  const pages = Math.ceil(first.count / (first.results.length || 1));
  for (let page = 2; page <= pages; page += 3) {
    const batch = Array.from(
      { length: Math.min(3, pages - page + 1) },
      (_, i) => articles(page + i),
    );
    for (const result of await Promise.all(batch)) collect(result);
  }
  return (
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    [...urls]
      .map((path) => '<url><loc>' + esc(origin + path) + '</loc></url>')
      .join('') +
    '</urlset>'
  );
}
