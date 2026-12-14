import React, { useState, useEffect, useCallback, useMemo } from 'react';
import DOMPurify from 'dompurify';
import { useRotation } from './rotation.js';
import { RestaurantMap, BranchMap } from './Maps.jsx';
import { Icon, Sheet } from './ui.jsx';
import branchIndex from './branchIndex.json';
import { rankPlaces, mapPool } from './ranking.js';
import './website.css';

const [, route, slug] = location.pathname.split('/');
const params = new URLSearchParams(location.search);
for (const [key, value] of [...params]) if (!value.trim()) params.delete(key);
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
const link = (field, value) => '/?' + new URLSearchParams({ [field]: value });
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
  ['Glorietta', 'mall', 'Glorietta', 'coffee'],
];
function Rating({ spot }) {
  if (!spot.score) return null;
  return (
    <span className="rating">
      {spot.score.toFixed(1)}/10 · {spot.reviews} reviews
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
    if (!path) return;
    const controller = new AbortController();
    fetch(api + path, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw Error(response.status);
        return response.json();
      })
      .then((data) => set({ data }))
      .catch((error) => {
        if (!controller.signal.aborted) set({ error: true });
      });
    return () => controller.abort();
  }, [path]);
  return state;
}
function Status({ error }) {
  return error ? (
    <div className="notice" role="alert">
      This page is unavailable.{' '}
      <button onClick={() => location.reload()}>Retry</button>
      <a href="/">Back to Discover</a>
    </div>
  ) : (
    <div className="notice" role="status">
      Loading…
    </div>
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
  const { data, error } = useData('articles/?' + params);
  return (
    <>
      <Heading>Stories from Remy Eats</Heading>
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
function BrowseGuides() {
  const { data, error } = useData('discovery/');
  const guides = useData('public/guides/').data;
  const [field, change] = useState(params.get('browse') === 'brand' ? 'brand' : 'mall');
  const [term, set] = useState('');
  const labels = data?.occasion_labels || {};
  const label = (value) =>
    field === 'budget' ? price(value) : labels[value] || value;
  const options = Object.entries(data?.facets[field] || {}).filter(([value]) =>
    label(value).toLowerCase().includes(term.toLowerCase()),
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
          <label className="rx-query">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder={'Find ' + fields[field].toLowerCase()}
              aria-label="Filter guides"
              value={term}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <Heading>
            {fields[field]} · {options.length}
          </Heading>
          <div className="guide-index">
            {options.map(([value, count]) => (
              <a href={link(field, value)} key={value}>
                <strong>{label(value)}</strong>
                <small>{count.toLocaleString()} spots</small>
                <Icon name="next" size={16} />
              </a>
            ))}
          </div>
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
      <div>
        {results.map((s) => (
          <Row key={s.id} spot={s} number={ids.indexOf(s.id) + 1} />
        ))}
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
function Branch() {
  const { data: r, error } = useData('public/restaurants/' + slug + '/');
  const reading = useData('public/reading/' + slug + '/').data;
  const s = reading?.branch;
  useEffect(() => {
    if (reading?.canonical_slug)
      location.replace(spotLink({ slug: reading.canonical_slug }));
  }, [reading]);
  if (reading?.canonical_slug) return <Status />;
  if (!r) return <Status error={error} />;
  const photos = [...new Set([s?.image, ...r.photos].filter(Boolean))];
  const votes = r.review_choice_counts;
  const reviews = r.reviews.filter((review) => review.notes?.trim());
  return (
    <>
      <div className="rx-section">
        <a href="/guides">← Dining guides</a>
        <Share />
      </div>
      <div className="branch-layout">
        {!!photos.length && (
          <div className="gallery">
            {photos.slice(0, 5).map((src, i) => (
              <Picture key={src} src={src} priority={!i} />
            ))}
          </div>
        )}
        <div>
          <small>
            {[s?.mall, s?.floor, s?.city].filter(Boolean).join(' · ') ||
              'Restaurant'}
          </small>
          <h1>{r.restaurant_name}</h1>
          <p>{r.address}</p>
          <div className="pills">
            {s?.meal_php ? (
              <strong>₱{s.meal_php} / person</strong>
            ) : (
              r.price && <a href={link('budget', r.price)}>{price(r.price)}</a>
            )}
            {s?.mall && <a href={link('mall', s.mall)}>{s.mall}</a>}
            {s?.cuisines.map((c) => (
              <a href={link('cuisine', c)} key={c}>
                {c}
              </a>
            ))}
            {r.tags.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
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
          <a
            className="branch-link"
            href={
              s?.brand
                ? link('brand', s.brand)
                : link('q', r.restaurant_name.split(',')[0].slice(0, 80))
            }
          >
            {s?.brand
              ? 'All ' + s.brand + ' branches'
              : 'Search for other branches'}{' '}
            <Icon name="next" />
          </a>
          {s?.recipe && (
            <a className="branch-link" href={storyLink(s.recipe)}>
              Cook at home · {s.recipe.title}
            </a>
          )}
        </div>
      </div>
      <BranchMap
        name={r.restaurant_name}
        address={r.address}
        coords={s?.coords}
      />
      <GuideCards guides={reading?.guides} />
      {!!reading?.stories?.length && (
        <>
          <Heading href="/articles">Related stories</Heading>
          <Stories items={reading.stories} />
        </>
      )}
      <Heading>Diner feedback</Heading>
      <p>
        {votes[1]} recommend · {votes[2]} mid · {votes[3]} skip
      </p>
      <div className="feedback">
        {reviews.map((review, i) => (
          <article key={i}>
            <small>
              {['', 'Recommend', 'Mid', 'Skip'][review.review_choice]} ·{' '}
              {date(review.review_date)}
            </small>
            <p>{review.notes}</p>
            <p>@{review.username}</p>
          </article>
        ))}
      </div>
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
function Discover() {
  const home = !params.size;
  const directory = useData(
    home ? 'discovery/' : 'discovery/?sort=discovery&' + params,
  );
  const mall = params.size === 1 ? params.get('mall') : null;
  const [point, locate] = useState(null);
  const shortlist = useData(
    home || mall ? 'public/shortlist/' + (mall ? '?' + params : point ? '?nearby=1' : '') : null,
  );
  const fallback = useData(
    (home || mall) && shortlist.error ? 'restaurants/map-search/' : null,
  );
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
  const pool = useMemo(() => {
    const rows =
      shortlist.data?.results ||
      (fallback.data && mapPool(fallback.data.restaurants, branchIndex));
    return rows
      ? rankPlaces(mall ? rows.filter((row) => row.mall === mall) : rows, point, shortlist.data?.nearby_radius_m)
      : null;
  }, [shortlist.data, fallback.data, point, mall]);
  const [ranked, rotate] = useRotation(pool);
  const carousel = ranked?.results.length > 0 && (
    <>
      <div className="rotation">
        <strong>
          {mall
            ? 'Diner favorites in ' + mall
            : ranked.nearby
              ? 'Nearby favorites'
              : 'Diner favorites'}
        </strong>
        {ranked.results.length > 1 && (
          <button onClick={rotate}>
            <Icon name="cycle" size={16} />
            Show different spots
          </button>
        )}
      </div>
      <div aria-live="polite">
        <Highlights key={ranked.results[0].id} rows={ranked.results} />
      </div>
    </>
  );
  const data = home ? ranked : directory.data;
  const error = home ? fallback.error : directory.error;
  const guides = useData(home ? 'public/guides/' : null).data;
  const articles = useData('articles/?page=1').data;
  const latest = articles?.results[0];
  const active = [...params].filter(
    ([k]) => !['page', 'all', 'sort'].includes(k),
  );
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
      <div className="rx-section">
        <h1>{home && ranked?.nearby ? 'Within 1.5 km' : 'Where to eat'}</h1>
        {home ? (
          <button className="nearby" disabled={waiting} onClick={nearby}>
            <Icon name="target" size={17} />
            {waiting ? 'Locating…' : point ? 'Clear location' : 'Near me'}
          </button>
        ) : (
          <a href="/guides">
            All guides <Icon name="next" size={14} />
          </a>
        )}
      </div>
      {mall && carousel}
      {home && (
        <>
          {(message || point) && (
            <p className="rank-note" role="status">
              {message ||
                (point && ranked && !ranked.results.length
                  ? 'No qualifying spots within 1.5 km. Clear location to explore Metro Manila.'
                  : point
                    ? 'Rated by diners · straight-line distance'
                    : '')}
            </p>
          )}
          {carousel}
          <div className="pills shortcuts">
            {leadCards.map(([title, field, value]) => (
              <a key={title} href={link(field, value)}>
                {title}
              </a>
            ))}
            <a href="/guides?browse=brand">Browse brands</a>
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
        <Status error={error} />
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
                <Heading href="/articles">Latest story</Heading>
                <a href={storyLink(latest)}>
                  <Picture src={latest.image} />
                  <strong>{latest.title}</strong>
                </a>
              </div>
            )}
          </Results>
        </>
      )}
      {articles && (
        <>
          <Heading href="/articles">Stories from Remy Eats</Heading>
          <Stories items={articles.results.slice(0, 3)} />
        </>
      )}
    </>
  );
}
export default function Directory() {
  useEffect(() => {
    const node = document.querySelector('main');
    const update = () => {
      const title = node.querySelector('h1,h2')?.textContent;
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
        <span className="rx-city">
          <Icon name="pin" size={16} />
          Metro Manila
        </span>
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
        {route === 'guides' ? (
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
          <Discover />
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
