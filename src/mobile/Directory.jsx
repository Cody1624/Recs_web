import {
  cleanParams,
  comparison,
  filteredTitle,
  guideTitle,
  guidePath as link,
} from './search.mjs';
import { sentiment, tone } from './feedback.js';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import DOMPurify from 'dompurify';
import { useRotation } from './rotation.js';
import { RestaurantMap, BranchMap } from './Maps.jsx';
import { Icon, Sheet } from './ui.jsx';
import branchIndex from './branchIndex.json';
import Skeleton from '../Skeleton';
import { rankPlaces, mapPool, MAKATI } from './ranking.js';
import './website.css';

const [, route, slug] = location.pathname.split('/');
const params = cleanParams(new URLSearchParams(location.search));
const initial = JSON.parse(
  document.getElementById('recs-data')?.textContent || '{}',
);
const fields = {
  mall: 'Malls',
  brand: 'Brands',
  city: 'Cities',
  area: 'Neighborhoods',
  cuisine: 'Cuisines',
  budget: 'Budget',
  occasion: 'Occasions',
  floor: 'Floor',
};
const date = (value) =>
  new Date(value).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

const price = (band) =>
  band === '<200' ? 'Under ₱200' : '₱' + band.replace('-', '–');
const spotLink = (s) =>
  s.slug ? '/restaurant/' + encodeURIComponent(s.slug) : link('q', s.name);
const storyLink = (s) => '/articles/' + encodeURIComponent(s.slug);
const guideLink = (s) => '/guides/' + encodeURIComponent(s.slug);
const leadCards = [
  ['Greenbelt', 'mall', 'Greenbelt', 'pizza'],
  ['Under ₱200', 'budget', '<200', 'brunch'],
  ['BGC', 'area', 'BGC', 'sushi'],
  ['Glorietta', 'mall', 'Glorietta'],
  ['Breakfast', 'cuisine', 'Breakfast'],
  ['Japanese', 'cuisine', 'Japanese'],
  ['Rockwell', 'area', 'Rockwell'],
  ['Ramen', 'cuisine', 'Ramen'],
  ['Filipino', 'cuisine', 'Filipino'],
  ['Pizza', 'cuisine', 'Pizza'],
  ['Korean', 'cuisine', 'Korean'],
  ['Bakery', 'cuisine', 'Bakery'],
  ['Greenhills', 'area', 'Greenhills'],
  ['Binondo', 'area', 'Binondo'],
  ['Italian', 'cuisine', 'Italian'],
  ['Thai', 'cuisine', 'Thai'],
  ['SM Megamall', 'mall', 'SM Megamall'],
  ['Alabang', 'area', 'Alabang'],
];
function Rating({ spot }) {
  if (!spot.score) return null;
  return (
    <span className="rating">
      <b data-tone={tone(spot.score * 10)}>{spot.score.toFixed(1)}/10</b> ·{' '}
      {spot.reviews} ratings
      {spot.km != null ? ' · ' + spot.km.toFixed(1) + ' km' : ''}
    </span>
  );
}
function Highlights({ rows }) {
  return (
    <div className="highlights">
      {rows.slice(0, 4).map((s) => (
        <a key={s.id} href={spotLink(s)}>
          <Picture src={s.image} priority />
          <div>
            <Rating spot={s} />
            <strong>{s.name}</strong>
            <p>
              {[
                s.area || s.mall || s.city,
                s.cuisines?.[0],
                s.budget && price(s.budget),
              ]
                .filter(Boolean)
                .join(' · ') || 'Find branch'}
            </p>
          </div>
        </a>
      ))}
    </div>
  );
}
const api = '/content-api/';
function useData(path) {
  const [state, set] = useState({});
  useEffect(() => {
    if (!path || initial[path]) return;
    const controller = new AbortController();
    fetch(api + path, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw Error(response.status);
        return response.json();
      })
      .then((data) => set({ data, path }))
      .catch((error) => {
        if (!controller.signal.aborted) set({ error: true, path });
      });
    return () => controller.abort();
  }, [path]);
  return initial[path]
    ? { data: initial[path] }
    : state.path === path
      ? state
      : {};
}
function Status({ error }) {
  return error ? (
    <div className="notice" role="alert">
      This page is unavailable.{' '}
      <button onClick={() => location.reload()}>Retry</button>
      <a href="/">Back to Discover</a>
    </div>
  ) : (
    <Skeleton />
  );
}
function Share() {
  const [label, set] = useState('Share');
  async function send() {
    try {
      if (navigator.share)
        await navigator.share({ title: document.title, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        set('Copied');
      }
    } catch (e) {
      if (e.name !== 'AbortError') window.prompt('Copy link', location.href);
    }
  }
  return (
    <button className="share" onClick={send}>
      <Icon name="share" size={16} />
      {label}
    </button>
  );
}
function Picture({ src, alt = '', priority = false }) {
  const [failed, set] = useState(false);
  return src && !failed ? (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      onError={() => set(true)}
    />
  ) : (
    <span className="no-photo">
      <Icon name="pin" size={26} />
    </span>
  );
}
function Heading({ children, href, label = 'See all' }) {
  return (
    <div className="rx-section">
      <h2>{children}</h2>
      {href && (
        <a href={href}>
          {label}
          <Icon name="next" size={14} />
        </a>
      )}
    </div>
  );
}
function Stories({ items = [] }) {
  return (
    <div className="story-grid">
      {items.map((s) => (
        <a key={s.id} href={storyLink(s)}>
          <Picture src={s.image} />
          <small>
            {date(s.created_at)} · {s.author}
          </small>
          <h2>{s.title}</h2>
        </a>
      ))}
    </div>
  );
}
function StorySearch() {
  return (
    <form className="story-search" action="/articles">
      <label className="rx-query">
        <Icon name="search" size={18} />
        <input
          type="search"
          aria-label="Search stories"
          name="search"
          defaultValue={params.get('search') || ''}
          placeholder="Search food stories"
        />
      </label>
      <button className="rx-primary">Search</button>
    </form>
  );
}
function Pager({ page, prev, next }) {
  const url = (n) => {
    const q = new URLSearchParams(params);
    q.set('page', n);
    return location.pathname + '?' + q;
  };
  return prev || next ? (
    <div className="rx-live-pager">
      {prev && <a href={url(page - 1)}>← Previous</a>}
      <span>Page {page}</span>
      {next && <a href={url(page + 1)}>Next page →</a>}
    </div>
  ) : null;
}
function Magazine() {
  const { data, error } = useData(
    'articles/?' + (params.toString() || 'page=1'),
  );
  return (
    <>
      <div className="rx-section">
        <h1>Metro Manila food stories</h1>
      </div>
      <StorySearch />
      {!data ? (
        <Status error={error} />
      ) : (
        <>
          <div className="pills">
            <a href="/articles">All stories</a>
            {['Ramen', 'Coffee', 'Pizza', 'Dessert', 'Makati'].map((t) => (
              <a key={t} href={'/articles?search=' + t}>
                {t}
              </a>
            ))}
          </div>
          <Heading>
            {data.count} {data.count === 1 ? 'story' : 'stories'}{' '}
            {params.get('search') && 'for “' + params.get('search') + '”'}
          </Heading>
          {data.results.length ? (
            <div className="magazine">
              <Stories items={data.results} />
            </div>
          ) : (
            <p>Try a restaurant name or another dish.</p>
          )}
          <Pager
            page={Number(params.get('page') || 1)}
            prev={data.previous}
            next={data.next}
          />
        </>
      )}
    </>
  );
}
function Reader() {
  const { data: s, error } = useData('articles/' + slug + '/');
  if (!s) return <Status error={error} />;
  const branch = s.restaurant;
  const subject =
    !branch &&
    s.title.match(
      /^(.{2,45}?) (?:opens|launches|introduces|unveils|brings|adds|returns|expands|debuts|offers)\b/i,
    )?.[1];
  const content = DOMPurify.sanitize(s.content, {
    ALLOWED_TAGS: [
      'h2',
      'h3',
      'h4',
      'p',
      'ul',
      'ol',
      'li',
      'strong',
      'em',
      'b',
      'i',
      'a',
      'br',
      'img',
      'blockquote',
      'figure',
      'figcaption',
      'hr',
      'table',
      'tbody',
      'thead',
      'tr',
      'td',
      'th',
      'div',
      'span',
    ],
    ALLOWED_ATTR: ['href', 'src', 'alt', 'title'],
  });
  return (
    <>
      <article className="reader">
        <div className="rx-section">
          <a href="/articles">← Stories</a>
          <Share />
        </div>
        <h1>{s.title}</h1>
        <p>
          By {s.author} · {date(s.created_at)}
        </p>
        {s.image && <Picture src={s.image} priority />}
        {branch && (
          <a
            className="branch-link"
            href={branch.slug ? spotLink(branch) : link('q', branch.name)}
          >
            <Icon name="pin" />
            {branch.name} <Icon name="next" />
          </a>
        )}
        {subject && (
          <a className="branch-link" href={link('q', subject)}>
            <Icon name="search" />
            Search for {subject} branches
          </a>
        )}
        <div
          className="story-body"
          dangerouslySetInnerHTML={{ __html: content }}
        />
        <a
          className="branch-link"
          href={branch?.slug ? spotLink(branch) : '/guides'}
        >
          {branch?.slug
            ? 'Visit ' + branch.name
            : 'Explore Metro Manila dining guides'}{' '}
          <Icon name="arrow" />
        </a>
      </article>
      <Heading href="/articles">Keep reading</Heading>
      <Stories items={s.recent_posts?.slice(0, 3)} />
    </>
  );
}
function GuideCards({ guides = [] }) {
  return guides.length ? (
    <>
      <Heading href={route === 'guides' && !slug ? null : '/guides'}>
        From Remy Eats
      </Heading>
      <div className="rx-rail">
        {guides.map((g) => (
          <a key={g.slug} href={guideLink(g)}>
            <Picture src={g.image} />
            <div>
              <span>{g.category}</span>
              <strong>{g.name}</strong>
              {g.disclosure && <span>See disclosure</span>}
            </div>
          </a>
        ))}
      </div>
    </>
  ) : null;
}
const mallSearch = (text) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

function MallDirectory({ options, locations }) {
  const [city, choose] = useState('');
  useEffect(() => {
    if (location.hash === '#mall-directory')
      document.getElementById('mall-directory')?.scrollIntoView();
  }, []);
  const groups = new Map();
  for (const item of options) {
    const key = locations[item[0]]?.city || 'Other locations';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  const cities = [...groups.keys()].sort(
    (a, b) =>
      Number(a === 'Other locations') - Number(b === 'Other locations') ||
      a.localeCompare(b),
  );
  const selected = groups.has(city) ? city : '';
  return (
    <>
      {cities.length > 1 && (
        <label className="mall-selector">
          Browse by city
          <select value={selected} onChange={(e) => choose(e.target.value)}>
            <option value="">All cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c} ({groups.get(c).length})
              </option>
            ))}
          </select>
        </label>
      )}
      {cities
        .filter((c) => !selected || selected === c)
        .map((c) => (
          <section className="mall-city" key={c}>
            <h3>{c}</h3>
            <div className="guide-index">
              {groups.get(c).map(([value, count]) => (
                <a href={link('mall', value)} key={value}>
                  <strong>{value}</strong>
                  <small>
                    {count.toLocaleString()} {count === 1 ? 'spot' : 'spots'}
                  </small>
                  <Icon name="next" size={16} />
                </a>
              ))}
            </div>
          </section>
        ))}
      <p className="rank-note">
        Mall locations from Recs and{' '}
        <a href="https://www.openstreetmap.org/copyright">
          © OpenStreetMap contributors
        </a>
      </p>
    </>
  );
}

function BrowseGuides() {
  const { data, error } = useData('discovery/');
  const guides = useData('public/guides/').data;
  const [field, change] = useState(
    params.get('browse') === 'brand' ? 'brand' : 'mall',
  );
  const [term, set] = useState('');
  const labels = data?.occasion_labels || {};
  const label = (value) =>
    field === 'budget' ? price(value) : labels[value] || value;
  const options = Object.entries(data?.facets[field] || {}).filter(([value]) =>
    field === 'mall'
      ? [
          value,
          data.mall_locations?.[value]?.city || '',
          ...(data.mall_locations?.[value]?.aliases || []),
        ].some((text) => mallSearch(text).includes(mallSearch(term)))
      : label(value).toLowerCase().includes(term.toLowerCase()),
  );
  return (
    <>
      <GuideCards guides={guides?.results} />
      <div className="rx-section">
        <h1>Dining guides</h1>
        <Share />
      </div>
      {!data ? (
        <Status error={error} />
      ) : (
        <>
          <div className="pills">
            {Object.keys(fields)
              .filter((k) => Object.keys(data.facets[k] || {}).length)
              .map((k) => (
                <button
                  key={k}
                  aria-pressed={k === field}
                  onClick={() => {
                    change(k);
                    set('');
                  }}
                >
                  {fields[k]}
                </button>
              ))}
          </div>
          <label className="rx-query" id="mall-directory">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder={
                field === 'mall'
                  ? 'Find a mall or city'
                  : 'Find ' + fields[field].toLowerCase()
              }
              aria-label="Filter guides"
              value={term}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <Heading>
            {fields[field]} · {options.length}
          </Heading>
          {field === 'mall' ? (
            <MallDirectory
              options={options}
              locations={data.mall_locations || {}}
            />
          ) : (
            <div className="guide-index">
              {options.map(([value, count]) => (
                <a href={link(field, value)} key={value}>
                  <strong>{label(value)}</strong>
                  <small>{count.toLocaleString()} spots</small>
                  <Icon name="next" size={16} />
                </a>
              ))}
            </div>
          )}
          {!options.length && <p>No matches. Try a shorter search.</p>}
        </>
      )}
    </>
  );
}
function Notes({ spot: s }) {
  return (
    <>
      {s.note && <p>{s.note}</p>}
      {s.recommendation && <p>{s.recommendation}</p>}
      {s.dishes?.length || s.order ? (
        <p>
          <strong>Order</strong> · {s.dishes?.join(', ') || s.order}
        </p>
      ) : null}
      {s.checked_on && <p>Checked {date(s.checked_on)}</p>}
      {!!s.inferred?.length && <p>Estimated · {s.inferred.join(', ')}</p>}
    </>
  );
}
function Row({ spot: s, number }) {
  return (
    <div className="rx-row">
      <a href={spotLink(s)}>
        <div className="rx-live-thumb">
          <Picture src={s.image} />
          {number > 0 && <b>{number}</b>}
        </div>
        <div>
          <strong>{s.name}</strong>
          {params.has('brand') && s.address && <p>{s.address}</p>}
          <p>
            {[s.wing || s.mall || s.area, s.floor, s.city]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <span>
            {[
              s.meal_php
                ? '₱' + s.meal_php.toLocaleString() + ' / person'
                : s.budget
                  ? price(s.budget)
                  : null,
              s.cuisines?.slice(0, 2).join(' · '),
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
          <Rating spot={s} />
          <Notes spot={s} />
          {s.recommenders_90d > 0 && (
            <p>
              {s.recommenders_90d}{' '}
              {s.recommenders_90d === 1 ? 'diner' : 'diners'} recommended · last
              90 days
            </p>
          )}
        </div>
        <Icon name="next" size={16} />
      </a>
    </div>
  );
}
function Results({ data, editorial = false, home = false, children }) {
  const [panel, setPanel] = useState(null);
  const [expanded, expand] = useState(false);
  const [locations, ids, results] = useMemo(() => {
    const results = data.results.filter(
      (s) => s.name?.trim() && (s.slug || s.score),
    );
    const spots = results.filter(
      (s) =>
        s.coords?.length === 2 &&
        s.coords[0] > 14.25 &&
        s.coords[0] < 14.9 &&
        s.coords[1] > 120.8 &&
        s.coords[1] < 121.3,
    );
    return [
      Object.fromEntries(
        spots.map((s) => [s.id, { ...s, area: s.mall || s.area || s.city }]),
      ),
      spots.map((s) => s.id),
      results,
    ];
  }, [data]);
  const open = useCallback(
    (value) =>
      Array.isArray(value)
        ? setPanel(value)
        : location.assign(spotLink(locations[value])),
    [locations],
  );
  const map = (expanded) => (
    <RestaurantMap
      {...{ locations, ids, open, expanded }}
      layout="finder"
      onExpand={() => setPanel('Map')}
    />
  );
  if (!results.length)
    return (
      <div className="notice">
        No branches match this selection.{' '}
        <a href="/guides">Browse other guides</a>
      </div>
    );
  return (
    <div className={'rx-results' + (!ids.length ? ' unpinned' : '')}>
      {!!ids.length && (
        <div className="rx-live-map">
          {map(false)}
          <p>{ids.length} mapped on this page · Tap a pin to explore</p>
          {children}
        </div>
      )}
      <div className={expanded ? '' : 'compact-results'}>
        {results.map((s) => (
          <Row key={s.id} spot={s} number={ids.indexOf(s.id) + 1} />
        ))}
        {results.length > 5 && (
          <button
            className="more-list"
            aria-expanded={expanded}
            onClick={() => expand(!expanded)}
          >
            {expanded ? 'Show fewer' : 'Show ' + (results.length - 5) + ' more'}
          </button>
        )}
        {home && (
          <a className="branch-link" href="/?all=1">
            All Metro Manila restaurants <Icon name="next" />
          </a>
        )}
        {!editorial && !home && (
          <Pager
            page={data.page}
            prev={data.page > 1}
            next={data.page * data.page_size < data.total}
          />
        )}
      </div>
      {panel && (
        <Sheet
          title={panel === 'Map' ? 'Restaurant map' : 'Nearby restaurants'}
          close={() => setPanel(null)}
        >
          {panel === 'Map'
            ? map(true)
            : panel.map((id) => <Row key={id} spot={locations[id]} />)}
        </Sheet>
      )}
    </div>
  );
}
function Guide() {
  const { data, error } = useData('public/guides/' + slug + '/');
  if (!data) return <Status error={error} />;
  return (
    <>
      <div className="rx-section">
        <a href="/guides">← Guides</a>
        <Share />
      </div>
      <small>
        {data.category} · {data.byline || 'Remy Eats'}
      </small>
      <h1>{data.name}</h1>
      <p>
        {data.total} spots · Updated {date(data.updated_at)}
      </p>
      {data.disclosure && <p className="notice">{data.disclosure}</p>}
      <Results data={data} editorial />
    </>
  );
}
function Download() {
  return (
    <section className="get-recs">
      <div>
        <h1>Keep your favorite spots close.</h1>
        <p>
          Save a place for date night, see what your friends ordered and keep a
          list for the next time someone asks where to eat.
        </p>
        <div className="stores">
          <a href="https://apps.apple.com/ph/app/recs-remy-eats/id6648794626">
            <img src="/apple-app-store.png" alt="" />
            <span>
              Download on the<b>App Store</b>
            </span>
          </a>
          <a href="https://play.google.com/store/apps/details?id=com.remyeats.remyapp&hl=en">
            <img src="/google-play-store.png" alt="" />
            <span>
              Get it on<b>Google Play</b>
            </span>
          </a>
        </div>
        <a className="branch-link" href="/">
          Explore restaurants on the web <Icon name="next" />
        </a>
      </div>
      <div className="phones">
        <img src="/lists.jpg" alt="Saved lists in Recs" />
        <img src="/restaurantsearch.jpg" alt="Restaurant search in Recs" />
      </div>
    </section>
  );
}
function FoodGallery({ items, name }) {
  const [active, select] = useState(null);
  const [count, show] = useState(6);
  const photo = items[active];
  const labels = new Map();
  items.forEach(({ dish, caption }, i) => {
    const text = (dish || caption || '').trim();
    if (text && text.length <= 40 && !labels.has(text.toLowerCase()))
      labels.set(text.toLowerCase(), { text, i });
  });
  const step = useCallback(
    (n) => select((i) => (i + n + items.length) % items.length),
    [items.length],
  );
  useEffect(() => {
    if (active === null) return;
    function keys(e) {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    }
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [active, step]);
  return (
    <>
      <section className="gallery food">
        <div className="food-grid">
          {items.slice(0, count).map(({ url, dish, caption }, i) => (
            <button
              key={url}
              onClick={() => select(i)}
              aria-label={'Open photo ' + (i + 1) + ' of ' + items.length}
            >
              <Picture
                src={url}
                alt={dish || caption || name}
                priority={i < 3}
              />
              {(dish || caption) && <span>{dish || caption}</span>}
            </button>
          ))}
        </div>
        {count < items.length && (
          <button className="branch-link" onClick={() => show((n) => n + 12)}>
            Show more photos · {items.length - count} left <Icon name="next" />
          </button>
        )}
      </section>
      {labels.size > 0 && (
        <div className="photo-index">
          <h2>From diner photos</h2>
          <div className="pills">
            {Array.from(labels.values())
              .slice(0, 12)
              .map(({ text, i }) => (
                <button key={i} onClick={() => select(i)}>
                  {text}
                </button>
              ))}
          </div>
        </div>
      )}
      {photo && (
        <Sheet
          title={name + ' · ' + (active + 1) + ' / ' + items.length}
          close={() => select(null)}
        >
          <div className="lightbox">
            <Picture
              key={photo.url}
              src={photo.url}
              alt={photo.dish || photo.caption || name}
              priority
            />
            <h2>{photo.dish}</h2>
            {photo.caption !== photo.dish && <p>{photo.caption}</p>}
            {items.length > 1 && (
              <div>
                <button onClick={() => step(-1)}>← Previous</button>
                <button onClick={() => step(1)}>Next →</button>
              </div>
            )}
          </div>
        </Sheet>
      )}
    </>
  );
}
function Outlets({ locations, current }) {
  const [panel, open] = useState(null);
  const pins = useMemo(
    () =>
      Object.fromEntries(
        locations
          .filter((x) => x.coords)
          .map((x) => [x.id, { ...x, area: x.mall || x.area || x.city }]),
      ),
    [locations],
  );
  const ids = useMemo(() => Object.values(pins).map((x) => x.id), [pins]);
  const choose = useCallback(
    (value) =>
      Array.isArray(value)
        ? open(value)
        : location.assign(spotLink(pins[value])),
    [pins],
  );
  const map = (expanded) => (
    <RestaurantMap
      locations={pins}
      ids={ids}
      open={choose}
      layout="finder"
      expanded={expanded}
      onExpand={() => open('map')}
    />
  );
  return (
    <section className="outlets" id="locations">
      <Heading href={link('brand', current.brand)}>
        Locations · {locations.length}
      </Heading>
      {ids.length > 0 && map(false)}
      <div className="outlet-links">
        {[...locations]
          .sort(
            (a, b) => Number(b.id === current.id) - Number(a.id === current.id),
          )
          .map((x) => (
            <a
              key={x.id}
              aria-current={x.id === current.id ? 'page' : undefined}
              href={spotLink(x)}
            >
              <strong>
                {x.mall || x.area || x.city}
                {x.id === current.id ? ' · This branch' : ''}
              </strong>
              <p>{x.address}</p>
            </a>
          ))}
      </div>
      {panel && (
        <Sheet title={current.brand} close={() => open(null)}>
          {panel === 'map'
            ? map(true)
            : panel.map((id) => <Row key={id} spot={pins[id]} />)}
        </Sheet>
      )}
    </section>
  );
}
function ReviewText({ notes }) {
  const [expanded, expand] = useState(false);
  const [long, mark] = useState(false);
  const ref = React.useRef(null);
  const id = React.useId();
  useEffect(() => {
    const node = ref.current;
    const check = () => {
      if (!expanded) mark(node.scrollHeight > node.clientHeight + 1);
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(node);
    return () => observer.disconnect();
  }, [expanded, notes]);
  return (
    <>
      <p id={id} ref={ref} className={expanded ? '' : 'review-preview'}>
        {notes}
      </p>
      {long && (
        <button
          className="review-toggle"
          aria-controls={id}
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      )}
    </>
  );
}
function Reviewer({ review }) {
  const [broken, fail] = useState(false);
  const name = review.username?.trim();
  return (
    <header className="review-author">
      {review.profile_picture && !broken ? (
        <img
          src={review.profile_picture}
          loading="lazy"
          alt=""
          onError={() => fail(true)}
        />
      ) : (
        <span aria-hidden="true">{name?.[0]?.toUpperCase() || 'R'}</span>
      )}
      <div>
        <strong>{name ? '@' + name : 'Recs diner'}</strong>
        <small>
          <b
            data-tone={
              ['neutral', 'positive', 'mixed', 'negative'][review.review_choice]
            }
          >
            {['', 'Recommend', 'Mid', 'Skip'][review.review_choice] ||
              'Reviewed'}
          </b>{' '}
          · {date(review.review_date)}
        </small>
      </div>
    </header>
  );
}
function FeedbackSummary({ score, branch }) {
  return (
    <section id="feedback">
      <h2>Diner feedback</h2>
      {score.total ? (
        <div className="vote-summary" data-tone={tone(score.percent)}>
          <div>
            <strong>{score.percent}% recommend</strong>
            <p>
              {score.total.toLocaleString()}{' '}
              {score.total === 1 ? 'vote' : 'votes'}
            </p>
          </div>
          {branch?.rating_count > 0 && (
            <div className="average">
              <strong>
                {branch.score.toFixed(1)}
                <span>/10</span>
              </strong>
              <p>
                Average of {branch.rating_count.toLocaleString()}{' '}
                {branch.rating_count === 1 ? 'rating' : 'ratings'}
              </p>
            </div>
          )}
          <div className="vote-breakdown">
            <div className="vote-bars" aria-hidden="true">
              {score.counts.map((n, i) => (
                <i key={i} style={{ width: (n / score.total) * 100 + '%' }} />
              ))}
            </div>
            <div className="vote-key">
              {['recommend', 'mid', 'skip'].map((text, i) => (
                <span key={text}>
                  <b>{score.counts[i]}</b> {text}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p>
          No recommendation votes yet
          {branch?.rating_count > 0 &&
            ' · ' +
              branch.score.toFixed(1) +
              '/10 average from ' +
              branch.rating_count +
              ' ratings'}
        </p>
      )}
    </section>
  );
}
function Branch() {
  const [shown, more] = useState(6);
  const { data: summary, error } = useData('public/restaurants/' + slug + '/');
  const { data: reading, error: readingError } = useData(
    'public/reading/' + slug + '/',
  );
  const s = reading?.branch;
  useEffect(() => {
    if (reading?.canonical_slug)
      location.replace(spotLink({ slug: reading.canonical_slug }));
  }, [reading]);
  if (reading?.canonical_slug || (!reading && !readingError && !error))
    return <Status />;
  if (!summary && !s) return <Status error={error} />;
  const r = summary || {
    restaurant_name: s.name,
    price: s.budget,
    address: s.address,
    photos: [],
    reviews: [],
    tags: [],
  };
  const byUrl = new Map();
  for (const item of [
    ...(reading?.gallery || []),
    ...r.photos.map((url) => ({ url })),
    { url: s?.image },
  ]) {
    if (item.url && !byUrl.has(item.url)) byUrl.set(item.url, item);
  }
  const photos = Array.from(byUrl.values());
  const multiple = reading?.locations?.length > 1;
  const score = sentiment(r.review_choice_counts);
  const reviews = r.reviews.filter((review) => review.notes?.trim());
  return (
    <>
      <div className="rx-section">
        <a href="/guides">← Dining guides</a>
        <Share />
      </div>
      <div className="branch-layout">
        {!!photos.length && (
          <FoodGallery items={photos} name={r.restaurant_name} />
        )}
        <div className="branch-info">
          <small>
            {[s?.mall, s?.floor, s?.city].filter(Boolean).join(' · ') ||
              'Restaurant'}
          </small>
          <h1>{r.restaurant_name}</h1>
          <div className="branch-facts">
            {s?.cuisines.map((c) => (
              <a key={c} href={link('cuisine', c)}>
                {c}
              </a>
            ))}
            {s?.meal_php ? (
              <span>₱{s.meal_php.toLocaleString()} per person</span>
            ) : (
              r.price && (
                <a href={link('budget', r.price)}>
                  {price(r.price)} per person
                </a>
              )
            )}
          </div>
          <p className="street">{r.address}</p>
          {(score.total > 0 || s?.rating_count > 0) && (
            <a className="vote-line" href="#feedback">
              {s?.rating_count > 0 && (
                <span className="average-mini">
                  {s.score.toFixed(1)}/10 <span>avg</span>
                </span>
              )}
              {score.total > 0 && (
                <strong data-tone={tone(score.percent)}>
                  {score.percent}% recommend
                </strong>
              )}
              <Icon name="next" size={14} />
            </a>
          )}
          {(s?.mall || r.tags.length > 0) && (
            <div className="amenities">
              {s?.mall && <a href={link('mall', s.mall)}>{s.mall}</a>}
              {r.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          )}
          {s && <Notes spot={s} />}
          <a
            className="branch-link"
            target="_blank"
            rel="noreferrer"
            href={
              'https://www.google.com/maps/dir/?api=1&destination=' +
              encodeURIComponent(
                s?.coords?.join(',') || r.restaurant_name + ', ' + r.address,
              )
            }
          >
            <Icon name="pin" />
            Get directions <Icon name="arrow" />
          </a>
          {multiple && (
            <a className="branch-link" href="#locations">
              All {s.brand} branches <Icon name="next" />
            </a>
          )}
          {s?.recipe && (
            <a className="branch-link" href={storyLink(s.recipe)}>
              Cook at home · {s.recipe.title}
            </a>
          )}
        </div>
      </div>
      {s && (
        <div className="pills">
          {['mall', 'area', 'city']
            .filter((k) => s[k])
            .map((k) => (
              <a key={k} href={link(k, s[k])}>
                {guideTitle(k, s[k])}
              </a>
            ))}
        </div>
      )}
      <GuideCards guides={reading?.guides} />
      {!!reading?.stories?.length && (
        <>
          <Heading href="/articles">Related stories</Heading>
          <Stories items={reading.stories} />
        </>
      )}
      {summary ? (
        <FeedbackSummary score={score} branch={s} />
      ) : error ? (
        <p>Diner feedback is temporarily unavailable.</p>
      ) : (
        <Skeleton />
      )}
      <div className="feedback">
        {reviews.slice(0, shown).map((review, i) => (
          <article key={i}>
            <Reviewer review={review} />
            <ReviewText notes={review.notes} />
          </article>
        ))}
      </div>
      {shown < reviews.length && (
        <button className="branch-link" onClick={() => more((n) => n + 6)}>
          Show more reviews · {reviews.length - shown} left <Icon name="next" />
        </button>
      )}
      {multiple ? (
        <Outlets locations={reading.locations} current={s} />
      ) : (
        <BranchMap
          name={r.restaurant_name}
          address={r.address}
          coords={s?.coords}
        />
      )}
    </>
  );
}
function Finder({ data }) {
  return (
    <form
      className="rx-live-search"
      action="/"
      onSubmit={(event) => {
        event.preventDefault();
        const query = new URLSearchParams();
        for (const [name, v] of new FormData(event.currentTarget))
          if (v.trim()) query.set(name, v.trim());
        location.assign('/?' + (query.toString() || 'all=1'));
      }}
    >
      <label className="rx-query">
        <Icon name="search" size={18} />
        <input
          type="search"
          name="q"
          aria-label="Restaurant, mall or dish"
          maxLength="80"
          placeholder="Restaurant, mall or dish"
          defaultValue={params.get('q') || ''}
        />
      </label>
      <details className="rx-filter-menu">
        <summary>
          Filters{' '}
          {Object.keys(fields).some((k) => params.get(k))
            ? '· ' + Object.keys(fields).filter((k) => params.get(k)).length
            : ''}
        </summary>
        <div className="rx-live-facets">
          {Object.entries(fields).map(([name, label]) => {
            const options = Object.entries(data?.facets?.[name] || {});
            const value = params.get(name) || '';
            if (!options.length && !value) return null;
            if (value && !options.some(([key]) => key === value))
              options.unshift([value, 0]);
            return (
              <label key={name}>
                {label}
                <select
                  name={name}
                  aria-label={name === 'cuisine' ? 'Cuisine' : label}
                  defaultValue={value}
                >
                  <option value="">All</option>
                  {options.map(([key, count]) => (
                    <option key={key} value={key}>
                      {name === 'budget'
                        ? price(key)
                        : data?.occasion_labels?.[key] || key}{' '}
                      ({count})
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
          <label>
            Checked meal up to ₱
            <input
              name="max_php"
              type="number"
              min="1"
              max="1000000"
              defaultValue={params.get('max_php') || ''}
              placeholder="Any price"
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              name="picks"
              value="true"
              defaultChecked={params.get('picks') === 'true'}
            />
            Checked recommendations
          </label>
        </div>
      </details>
      <button className="rx-primary">Search</button>
    </form>
  );
}
function Discover({ point, message }) {
  const home = !params.size;
  const directory = useData(
    home ? 'discovery/' : 'discovery/?sort=discovery&' + params,
  );
  const mall = params.size === 1 ? params.get('mall') : null;
  const shortlist = useData(
    home || mall
      ? 'public/shortlist/' + (mall ? '?' + params : point ? '?nearby=1' : '')
      : null,
  );
  const fallback = useData(
    (home || mall) && shortlist.error ? 'restaurants/map-search/' : null,
  );
  const pool = useMemo(() => {
    const rows =
      shortlist.data?.results ||
      (fallback.data && mapPool(fallback.data.restaurants, branchIndex));
    return rows
      ? rankPlaces(
          mall ? rows.filter((row) => row.mall === mall) : rows,
          mall ? null : point || MAKATI,
          point
            ? (shortlist.data?.nearby_radius_m ?? 2000)
            : (shortlist.data?.default_radius_m ?? 5000),
        )
      : null;
  }, [shortlist.data, fallback.data, point, mall]);
  const [ranked, rotate, mapped] = useRotation(pool);
  const [paused, pause] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [hover, focus] = useState(false);
  const canCycle = ranked?.results.length > 4;
  useEffect(() => {
    if (!canCycle || paused || hover) return;
    const timer = setInterval(() => {
      if (!document.hidden) rotate();
    }, 3000);
    return () => clearInterval(timer);
  }, [canCycle, paused, hover, rotate]);
  const carousel = ranked?.results.length > 0 && (
    <section aria-label="Featured restaurants">
      <div className="rotation">
        <strong>
          {mall
            ? 'Diner favorites in ' + mall
            : point
              ? 'Nearby favorites'
              : 'Diner favorites'}
        </strong>
        {canCycle && (
          <button className="cycle-control" onClick={() => pause(!paused)}>
            {paused ? 'Play' : 'Pause'}
          </button>
        )}
        {ranked.results.length > 1 && (
          <button onClick={rotate}>
            <Icon name="cycle" size={16} />
            Next spots
          </button>
        )}
      </div>
      <div
        onMouseEnter={() => focus(true)}
        onMouseLeave={() => focus(false)}
        onTouchStart={() => pause(true)}
        onFocus={() => pause(true)}
      >
        <Highlights key={ranked.results[0].id} rows={ranked.results} />
      </div>
    </section>
  );
  const data = home ? mapped : directory.data;
  const error = home ? fallback.error : directory.error;
  const guides = useData(home ? 'public/guides/' : null).data;
  const articles = useData('articles/?page=1').data;
  const latest = articles?.results.slice(0, 5);
  const active = [...params].filter(
    ([k]) => !['page', 'all', 'sort'].includes(k),
  );
  const answer =
    data && active.length === 1 ? comparison(active[0][0], data.results) : '';
  const remove = (key) => {
    const q = new URLSearchParams(params);
    q.delete(key);
    q.delete('page');
    return '/?' + (q.toString() || 'all=1');
  };
  const display = ([key, value]) =>
    key === 'budget'
      ? price(value)
      : key === 'max_php'
        ? 'Up to ₱' + value
        : key === 'picks'
          ? 'Checked recommendations'
          : data?.occasion_labels?.[value] || value;
  return (
    <>
      {!home && (
        <div className="rx-section">
          <h1>{filteredTitle(params)}</h1>
          <a href="/guides">
            All guides <Icon name="next" size={14} />
          </a>
        </div>
      )}
      {answer && <p className="rank-note">{answer}</p>}
      {mall && data?.mall_locations?.[mall]?.coords && (
        <p className="rank-note mall-point">
          {data.mall_locations[mall].city}
          <a
            href={
              'https://www.google.com/maps/search/?api=1&query=' +
              data.mall_locations[mall].coords.join(',')
            }
            target="_blank"
            rel="noreferrer"
          >
            View mall on map ↗
          </a>
          <small>
            {data.mall_locations[mall].source === 'Recs' ? (
              'Approximate center from Recs'
            ) : (
              <a href="https://www.openstreetmap.org/copyright">
                © OpenStreetMap contributors
              </a>
            )}
          </small>
        </p>
      )}
      {mall && carousel}
      {home && (
        <>
          <h1 className="screen-only">Where to eat in Metro Manila</h1>
          {(message || (point && ranked && !ranked.results.length)) && (
            <p className="rank-note" role="status">
              {message ||
                'No qualifying spots within 2 km. Clear location to explore Makati.'}
            </p>
          )}
          {!pool && !error ? <Skeleton /> : carousel}
          <div className="pills shortcuts">
            <a href="/guides#mall-directory">Malls</a>
            <a href="/guides?browse=brand">Brands</a>
            {leadCards.map(([title, field, value]) => (
              <a key={title} href={link(field, value)}>
                {title}
              </a>
            ))}
            <a href="/guides">All guides →</a>
          </div>
          <GuideCards guides={guides?.results.slice(0, 4)} />
        </>
      )}
      <Finder data={directory.data} />
      {!!active.length && (
        <div className="pills">
          {active.map((pair) => (
            <a key={pair[0]} href={remove(pair[0])}>
              {display(pair)} <Icon name="close" size={13} />
            </a>
          ))}
          <a href="/?all=1">Clear all</a>
        </div>
      )}
      {!data ? (
        home && !error ? null : (
          <Status error={error} />
        )
      ) : point && !data.results.length ? null : (
        <>
          <div className="rx-section">
            <h2>
              {home
                ? 'On the map'
                : active.length
                  ? display(active[0])
                  : 'Metro Manila'}{' '}
              <small>
                · {(home ? data.results.length : data.total).toLocaleString()}{' '}
                spots
              </small>
            </h2>
            {home ? (
              <a href="/guides">
                Browse guides <Icon name="next" size={14} />
              </a>
            ) : (
              <Share />
            )}
          </div>
          <Results data={data} home={home}>
            {latest && (
              <div className="desktop-story">
                <Heading href="/articles">Latest stories</Heading>
                {latest.map((story) => (
                  <a key={story.slug} href={storyLink(story)}>
                    <Picture src={story.image} />
                    <strong>{story.title}</strong>
                  </a>
                ))}
              </div>
            )}
          </Results>
        </>
      )}
      {articles && (
        <>
          <div
            className={
              data?.results.length ? 'mobile-news magazine' : 'magazine'
            }
          >
            <Heading href="/articles">Latest stories</Heading>
            <Stories items={latest} />
          </div>
        </>
      )}
    </>
  );
}
export default function Directory() {
  const [point, locate] = useState(null);
  const [message, notify] = useState('');
  const [waiting, wait] = useState(false);
  function nearby() {
    if (point) {
      locate(null);
      notify('');
      return;
    }
    const fail = () => {
      wait(false);
      notify('Location unavailable. Choose a mall or district below.');
    };
    if (!navigator.geolocation) return fail();
    wait(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        wait(false);
        const { latitude, longitude } = coords;
        if (
          latitude < 14.25 ||
          latitude > 14.9 ||
          longitude < 120.8 ||
          longitude > 121.3
        ) {
          notify(
            'Coverage is limited to Metro Manila. Choose a neighborhood below.',
          );
          return;
        }
        locate([latitude, longitude]);
        notify('');
      },
      fail,
      { timeout: 9000, maximumAge: 0 },
    );
  }

  useEffect(() => {
    if (document.getElementById('recs-data')) return;
    const node = document.querySelector('main');
    const update = () => {
      const title = (node.querySelector('h1') || node.querySelector('h2'))
        ?.textContent;
      if (title) document.title = title + ' | Recs';
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(node, { subtree: true, childList: true });
    return () => observer.disconnect();
  }, []);
  return (
    <div className="recs rx-directory">
      <header className="rx-head">
        <a className="rx-logo" href="/">
          recs
        </a>
        {!route && !params.size ? (
          <button
            className="rx-city location-toggle"
            onClick={nearby}
            disabled={waiting}
            aria-label={
              point
                ? 'Clear location and return to Makati'
                : 'Near me · use my location'
            }
            title={point ? 'Clear location' : 'Use my location'}
          >
            <Icon name="target" size={16} />
            {waiting ? 'Locating…' : point ? 'Near me · 2 km' : 'Makati · 5 km'}
            <Icon name={point ? 'close' : 'next'} size={13} />
          </button>
        ) : (
          <span className="rx-city">
            <Icon name="pin" size={16} />
            Metro Manila
          </span>
        )}
        <a className="rx-city" href="/download">
          Get the app
        </a>
      </header>
      <nav aria-label="Main">
        {[
          ['', 'home', 'Discover'],
          ['guides', 'lists', 'Guides'],
          ['articles', 'book', 'Stories'],
        ].map(([path, icon, title]) => (
          <a
            key={path}
            href={'/' + path}
            aria-current={route === path ? 'page' : undefined}
          >
            <Icon name={icon} />
            {title}
          </a>
        ))}
      </nav>
      <main>
        {route === 'download' ? (
          <Download />
        ) : route === 'guides' ? (
          slug ? (
            <Guide />
          ) : (
            <BrowseGuides />
          )
        ) : route === 'articles' ? (
          slug ? (
            <Reader />
          ) : (
            <Magazine />
          )
        ) : route === 'restaurant' && slug ? (
          <Branch />
        ) : (
          <Discover point={point} message={message} />
        )}
      </main>
      <footer>
        <a href="/about">About Recs</a> ·{' '}
        <a href="/app-privacy-policy">Privacy</a> ·{' '}
        <a href="/terms-of-service">Terms</a>
      </footer>
    </div>
  );
}
