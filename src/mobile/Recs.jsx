import React, { useEffect, useState, useMemo } from 'react';
import {
  places,
  collections,
  stories,
  diners,
  ids,
  money,
  photo,
  locationLine,
} from './catalog.js';
import { CityMap, Sheet, Icon } from './ui.jsx';

const tabs = [
  ['home', 'Discover', 'home'],
  ['lists', 'Lists', 'lists'],
  ['nearby', 'Nearby', 'map'],
  ['stories', 'Stories', 'book'],
];
const go = (path) => {
  location.hash = '/' + path;
};
const readPath = () => location.hash.replace(/^#\/?/, '') || 'home';
const key = 'recs-preview-v1';
function loadProfile() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
const categories = {
  city: ['City', [...new Set(ids.map((id) => places[id].city))]],
  mall: ['Mall', ['Greenbelt', 'Glorietta', 'Power Plant Mall']],
  occasion: [
    'Occasion',
    ['Date night', 'With friends', 'Brunch', 'Grill night'],
  ],
  cap: ['Per person', ['200', '500', '800', '1000']],
  cuisine: ['Cuisine', [...new Set(ids.map((id) => places[id].cuisine))]],
  floor: ['Floor', ['Ground floor', 'Level 2']],
};
function matching(filters) {
  return ids.filter((id) => {
    const p = places[id],
      tags = Object.values(collections)
        .filter((g) => g[3].includes(id))
        .map((g) => g[0]);
    return Object.entries(filters).every(([k, val]) => {
      if (!val) return true;
      if (k === 'q')
        return val
          .toLowerCase()
          .trim()
          .split(/\s+/)
          .every((word) =>
            [p.name, p.order, p.cuisine, p.why, p.city, p.area, ...tags]
              .join(' ')
              .toLowerCase()
              .includes(word),
          );
      if (k === 'mall') return p.area.startsWith(val);
      if (k === 'floor') return p.floor === (val === 'Level 2' ? 2 : 1);
      if (k === 'cap') return p.price <= Number(val);
      if (k === 'occasion') return tags.includes(val);
      return p[k] === val;
    });
  });
}
function FilterForm({ filters, apply }) {
  const [draft, setDraft] = useState(filters);
  const count = matching(draft).length;
  return (
    <form
      className="rx-filters"
      onSubmit={(e) => {
        e.preventDefault();
        apply(draft);
      }}
    >
      {Object.entries(categories).map(([key, [title, options]]) => (
        <label key={key}>
          {title}
          <select
            aria-label={title}
            value={draft[key] || ''}
            onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
          >
            <option value="">Any</option>
            {options.map((o) => (
              <option value={o} key={o}>
                {key === 'cap' ? 'Up to ' + money(+o) : o}
              </option>
            ))}
          </select>
        </label>
      ))}
      <button type="button" onClick={() => setDraft({})}>
        Reset all
      </button>
      <button className="rx-primary" disabled={!count}>
        Show {count} spots
      </button>
    </form>
  );
}
export default function Recs() {
  const [path, setPath] = useState(readPath);
  const [route, search = ''] = path.split('?');
  const [page, id, mode] = route.split('/');
  const [profile, setProfile] = useState(loadProfile);
  const [panel, setPanel] = useState('');
  const [notice, setNotice] = useState('');
  const [manualLink, setManualLink] = useState('');
  const { guides = [], saved = [], following = [] } = profile;
  const filters = useMemo(
    () => Object.fromEntries(new URLSearchParams(search)),
    [search],
  );
  const results = useMemo(() => matching(filters), [filters]);
  const group = Object.hasOwn(collections, id) ? collections[id] : null,
    place = ids.includes(id) ? places[id] : null,
    story = Object.hasOwn(stories, id) ? stories[id] : null;
  const tab =
    {
      log: 'me',
      ethics: 'stories',
      guide: 'lists',
      person: 'lists',
      rank: 'lists',
      story: 'stories',
      place: 'home',
      feed: 'home',
    }[page] || page;
  useEffect(() => {
    if (!history.state?.recs) history.replaceState({ recs: false }, '');
    function change() {
      if (history.state == null) history.replaceState({ recs: true }, '');
      setPath(readPath());
      setPanel('');
      setNotice('');
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    document.title =
      (document.querySelector('.recs h1')?.textContent || 'Metro Manila') +
      ' · Recs';
  }, [path]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 2100);
    return () => clearTimeout(timer);
  }, [notice]);
  function persist(change, message) {
    const next = { ...profile, ...change };
    setProfile(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setNotice(message);
    } catch {
      setNotice('Available for this visit only');
    }
  }
  function toggle(field, list, value) {
    const active = list.includes(value);
    persist(
      { [field]: active ? list.filter((v) => v !== value) : [...list, value] },
      field === 'following'
        ? active
          ? 'Unfollowed'
          : 'Following'
        : active
          ? 'Removed from saved'
          : 'Saved on this device',
    );
  }
  async function share(target = path) {
    const url = location.href.split('#')[0] + '#/' + target;
    try {
      if (navigator.share) await navigator.share({ url });
      else {
        await navigator.clipboard.writeText(url);
        setNotice('Link copied');
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        setManualLink(url);
        setPanel('Share link');
      }
    }
  }
  const apply = (next) => {
    const params = new URLSearchParams(
      Object.entries(next).filter(([, v]) => v),
    );
    setPanel('');
    go('nearby' + (params.size ? '?' + params : ''));
  };
  const icon = (name, label, action, filled = false) => (
    <button
      type="button"
      className={'rx-icon' + (filled ? ' marked' : '')}
      onClick={action}
      aria-label={label}
    >
      <Icon name={name} filled={filled} />
    </button>
  );
  const bookmark = (key, collection = false) => {
    const list = collection ? guides : saved;
    return icon(
      'save',
      (list.includes(key) ? 'Unsave ' : 'Save ') +
        (collection ? collections[key][0] : places[key].name),
      () => toggle(collection ? 'guides' : 'saved', list, key),
      list.includes(key),
    );
  };
  const bar = (name, href = 'home', shareable = false) => (
    <div className="rx-bar">
      {icon('back', 'Back', () =>
        history.state?.recs ? history.back() : go(href),
      )}
      <strong>{name}</strong>
      {shareable ? icon('share', 'Share', () => share()) : <i />}
    </div>
  );

  const section = (title, target, action = 'See all') => (
    <div className="rx-section">
      <h2>{title}</h2>
      {target && (
        <a href={'#/' + target}>
          {action}
          <Icon name="next" size={14} />
        </a>
      )}
    </div>
  );
  const switches = (links, active) => (
    <div className="rx-switch">
      {links.map(([key, label]) => (
        <a
          key={key}
          aria-current={key === active ? 'page' : undefined}
          href={'#/' + key}
        >
          {label}
        </a>
      ))}
    </div>
  );
  const row = (key, i, priceForTwo = false, score = null) => {
    const p = places[key];
    return (
      <div className="rx-row" key={key}>
        <a href={'#/place/' + key}>
          <div>
            <img src={photo(p.photo)} alt="" />
            {i != null && <b>{i + 1}</b>}
          </div>
          <div>
            <strong>{p.name}</strong>
            <p>{locationLine(p)}</p>
            <span>
              {score ? score.toFixed(1) + ' / 10 · ' : ''}
              {money(p.price * (priceForTwo ? 2 : 1))}
              {priceForTwo ? ' for two' : ' / person'}
            </span>
            <p>{p.order || p.cuisine}</p>
          </div>
        </a>
        {bookmark(key)}
      </div>
    );
  };
  const rows = (list, two = false, scored = false) =>
    list.map((k, i) => row(k, i, two, null));
  const cards = (list, rail = false) => (
    <div className={rail ? 'rx-rail' : 'rx-grid'}>
      {list.map((k) => {
        const [title, , image, items] = collections[k];
        return (
          <a key={k} href={'#/guide/' + k}>
            <img alt="" src={photo(image)} />
            <div>
              <strong>{title}</strong>
              <span>
                {items.length} {items.length === 1 ? 'spot' : 'spots'}
              </span>
            </div>
          </a>
        );
      })}
    </div>
  );
  function map(list, layout = 'finder', expanded = false) {
    return list.length ? (
      <CityMap
        locations={places}
        ids={list}
        layout={layout}
        expanded={expanded}
        open={openMarker}
        onExpand={() => setPanel('Map')}
      />
    ) : null;
  }
  const openMarker = React.useCallback(
    (v) => (Array.isArray(v) ? setPanel(v) : go('place/' + v)),
    [],
  );
  const currentMap =
    page === 'guide' && group
      ? group[3]
      : page === 'nearby'
        ? results
        : page === 'place' && place
          ? [id]
          : collections.best[3];
  const article = (key, large = false) => {
    const a = stories[key];
    return (
      <a
        className={'rx-story' + (large ? ' lead' : '')}
        key={key}
        href={'#/story/' + key}
      >
        <img alt="" src={photo(a.image)} />
        <div>
          <small>{a.series}</small>
          <h2>{a.title}</h2>
          {large && <p>{a.intro}</p>}
        </div>
      </a>
    );
  };
  const searchBar = (
    <form
      className="rx-query"
      key={search}
      onSubmit={(e) => {
        e.preventDefault();
        apply({ ...filters, q: e.target.term.value.trim() });
      }}
    >
      <button aria-label="Search">
        <Icon name="search" size={19} />
      </button>
      <input
        name="term"
        type="search"
        placeholder="Restaurant, mall or dish"
        defaultValue={filters.q}
        aria-label="Restaurant, mall or dish"
        onChange={(e) => {
          if (!e.target.value && filters.q) apply({ ...filters, q: '' });
        }}
      />
      {icon('filters', 'Filters', () => setPanel('Filters'))}
    </form>
  );
  const homeHeader = (
    <div className="rx-head">
      <a href="#/home" className="rx-logo">
        recs
      </a>
      <button className="rx-city" onClick={() => setPanel('Where to eat')}>
        <Icon name="pin" size={16} />
        Metro Manila
        <Icon name="down" size={14} />
      </button>
      <div>
        {icon('search', 'Find a restaurant', () => go('nearby'))}
        {null}
      </div>
    </div>
  );
  const friend = (n, showPost = false) => {
    const user = diners[n];
    return (
      <div key={n} className="rx-person">
        <div>
          <a href={'#/person/' + n}>
            <b>{user.initials}</b>
            <strong>{user.name}</strong>
          </a>
          <button onClick={() => toggle('following', following, n)}>
            {following.includes(n) ? 'Following' : 'Follow'}
          </button>
        </div>
        {showPost ? (
          <>
            <p>{user.quote}</p>
            {row(user.ids[0])}
          </>
        ) : (
          <a className="rx-strip" href={'#/person/' + n}>
            {user.ids.map((k) => (
              <img key={k} alt={places[k].name} src={photo(places[k].photo)} />
            ))}
          </a>
        )}
      </div>
    );
  };
  const blank = (line, link = 'nearby', label = 'Explore restaurants') => (
    <div className="rx-empty">
      <p>{line}</p>
      <a href={'#/' + link}>{label}</a>
    </div>
  );
  function render() {
    if (page === 'home')
      return (
        <>
          {homeHeader}
          {section('Explore guides', 'lists')}
          {cards(
            ['greenbelt', 'date', 'sulit', 'makati', 'cheap', 'glorietta'],
            true,
          )}
          {section('Remy’s Top Picks', 'guide/best', 'Full list')}
          {map(currentMap, 'atlas')}
          {rows(currentMap)}
          {section('Dining with friends', 'feed', 'Feed')}
          {friend(following[0] ?? 0, true)}
          {section('Stories', 'stories')}
          {article('breakfast', true)}
        </>
      );
    if (page === 'nearby')
      return (
        <>
          <div className="rx-title">
            <h1>Nearby</h1>
            {icon('share', 'Share results', () => share())}
          </div>
          {searchBar}
          <div className="rx-chips">
            {Object.entries(filters).map(([k, v]) => (
              <button
                key={k}
                className="selected"
                onClick={() => apply({ ...filters, [k]: '' })}
              >
                {k === 'cap' ? money(+v) : v} ×
              </button>
            ))}
            {!search &&
              [
                ['mall', 'Greenbelt'],
                ['occasion', 'Date night'],
                ['cap', '200'],
                ['city', 'Makati'],
              ].map(([k, v]) => (
                <button key={k} onClick={() => apply({ [k]: v })}>
                  {k === 'cap' ? 'Up to ₱200' : v}
                </button>
              ))}
            {search && <button onClick={() => apply({})}>Reset all</button>}
          </div>
          {map(results)}
          {section(results.length + ' spots in Metro Manila')}
          {results.length
            ? rows(results)
            : blank(
                'No matches. Try another dish or remove a filter.',
                'nearby',
                'Clear filters',
              )}
        </>
      );
    if (page === 'lists') {
      const category = mode || 'All';
      return (
        <>
          <div className="rx-title">
            <h1>Lists</h1>
          </div>
          {switches(
            [
              ['lists', 'Guides'],
              ['lists/top', 'Top 10s'],
              ['lists/board', 'Leaderboard'],
            ],
            ['top', 'board'].includes(id) ? 'lists/' + id : 'lists',
          )}
          {id === 'top' ? (
            <>
              {section('Diners’ shortlists')}
              {diners.map((_, i) => friend(i))}
            </>
          ) : id === 'board' ? (
            <>
              {section('Most recommended')}
              <p>
                By appearances in three sample diner lists. Ties are
                alphabetical.
              </p>
              {ids
                .map((k) => [k, diners.filter((d) => d.ids.includes(k)).length])
                .filter(([, n]) => n)
                .sort(
                  ([a, x], [b, y]) =>
                    y - x || places[a].name.localeCompare(places[b].name),
                )
                .map(([k, n], i) => (
                  <div key={k} className="rx-board">
                    {row(k, i)}
                    <small>
                      {n} {n === 1 ? 'list' : 'lists'}
                    </small>
                  </div>
                ))}
            </>
          ) : (
            <>
              <div className="rx-chips">
                {['All', 'Malls', 'Cities', 'Occasions', 'Budget'].map((c) => (
                  <a
                    href={c === 'All' ? '#/lists' : '#/lists/browse/' + c}
                    className={category === c ? 'selected' : ''}
                    key={c}
                  >
                    {c}
                  </a>
                ))}
              </div>
              {cards(
                [
                  'best',
                  ...Object.keys(collections).filter((k) => k !== 'best'),
                ].filter(
                  (k) => category === 'All' || collections[k][1] === category,
                ),
              )}
            </>
          )}
        </>
      );
    }
    if (page === 'guide' && group)
      return (
        <>
          {bar('Remy Eats guide', 'lists', true)}
          <div className="rx-title">
            <h1>{group[0]}</h1>
            {bookmark(id, true)}
          </div>
          <p className="rx-intro">
            {group[4] ||
              group[3].length + ' picks from Remy Eats in Metro Manila.'}
          </p>
          {map(currentMap, id === 'crawl' ? 'trail' : 'finder')}
          {id === 'crawl' && (
            <p className="rx-inline">
              Coffee → Dinner → Dessert · ₱920 per person
            </p>
          )}
          {['greenbelt', 'glorietta', 'power'].includes(id) && (
            <a
              className="rx-inline"
              href={'#/nearby?mall=' + encodeURIComponent(group[0])}
            >
              Filter by floor, price or cuisine{' '}
              <Icon name="filters" size={17} />
            </a>
          )}
          {rows(currentMap, id === 'date')}
          {section('More guides', 'lists')}
          {cards(
            ['sulit', 'date', 'greenbelt', 'makati'].filter((k) => k !== id),
            true,
          )}
        </>
      );
    if (page === 'place' && place) {
      return (
        <>
          {bar('Restaurant', 'nearby', true)}
          <img
            className="rx-cover"
            src={photo(place.photo)}
            alt={place.cuisine}
          />
          <div className="rx-title">
            <h1>{place.name}</h1>
            {bookmark(id)}
          </div>
          <p>
            {place.cuisine} · {locationLine(place)}
          </p>
          <div className="rx-actions">
            <a
              target="_blank"
              rel="noreferrer"
              href={
                'https://www.google.com/maps/dir/?api=1&destination=' +
                encodeURIComponent(
                  place.area + ', ' + place.city + ', Philippines',
                )
              }
            >
              Area directions ↗
            </a>
          </div>
          {place.order && (
            <>
              <div className="rx-verdict">
                <small>Remy Eats · {place.why}</small>
                <p>{place.note}</p>
              </div>
              <div className="rx-bill">
                <strong>What to order</strong>
                <div>
                  <span>{place.order}</span>
                  <b>{money(place.price)}</b>
                </div>
                <p>Sample bill · 1 person · Dec 2026</p>
              </div>
            </>
          )}
          {map(currentMap)}
          {Object.keys(stories)
            .filter((k) => stories[k].id === id)
            .map((k) => article(k))}
          {Object.values(collections).some((g) => g[3].includes(id)) && (
            <>
              {section('In these guides')}
              {cards(
                Object.keys(collections).filter((k) =>
                  collections[k][3].includes(id),
                ),
                true,
              )}
            </>
          )}
          {section('Diner activity', 'feed', 'View feed')}
          {!place.rating && !diners.some((d) => d.ids.includes(id)) && (
            <p>No diner ratings yet. Check back for diner recommendations.</p>
          )}
          {place.rating && (
            <p>
              {place.rating}/10 · {place.reviews} sample reviews
            </p>
          )}
          {diners
            .filter((d) => d.ids.includes(id))
            .map((d) => (
              <p key={d.name}>{d.name} added this to their shortlist.</p>
            ))}
          {ids.some((k) => k !== id && places[k].city === place.city) &&
            section('More in ' + place.city)}
          {ids
            .filter((k) => k !== id && places[k].city === place.city)
            .slice(0, 2)
            .map((k) => row(k))}
        </>
      );
    }
    if (page === 'stories')
      return (
        <>
          <div className="rx-title">
            <h1>Stories</h1>
            <small>By Remy Eats</small>
          </div>
          {Object.keys(stories).map((k, i) => article(k, i === 0))}
          <a className="rx-inline" href="#/ethics">
            How we choose our picks <Icon name="next" size={16} />
          </a>
        </>
      );
    if (page === 'story' && story)
      return (
        <>
          {bar(story.series, 'stories', true)}
          <img className="rx-cover" src={photo(story.image)} alt="" />
          <div className="rx-prose">
            <h1>{story.title}</h1>
            <small>Remy Eats · Sample story</small>
            <p>{story.intro}</p>
            {story.sections.map(([title, text]) => (
              <section key={title}>
                <h2>{title}</h2>
                <p>{text}</p>
              </section>
            ))}
          </div>
          {row(story.id)}
          <a className="rx-inline" href={'#/guide/' + story.guide}>
            Explore {collections[story.guide][0]} <Icon name="arrow" />
          </a>
        </>
      );
    if (page === 'feed')
      return (
        <>
          {bar('Diner feed')}
          {switches(
            [
              ['feed', 'Discover diners'],
              ['feed/following', 'Following'],
            ],
            id ? 'feed/following' : 'feed',
          )}
          {id && !following.length
            ? blank(
                'Follow diners to see their recommendations.',
                'feed',
                'Find diners',
              )
            : diners.map((d, n) =>
                !id || following.includes(n) ? friend(n, true) : null,
              )}
        </>
      );
    if (page === 'person' && Number.isInteger(+id) && diners[id]?.ids)
      return (
        <>
          {bar('Diner profile', 'lists/top', true)}
          {friend(+id)}
          {section('Top spots')}
          {rows(diners[id].ids)}
        </>
      );
    if (page === 'ethics')
      return (
        <>
          {bar('Remy Eats', 'stories')}
          <div className="rx-prose">
            <h1>How we choose</h1>
            <p>
              Remy’s Top Picks are editorial selections. A restaurant can’t buy
              a place or a higher rank.
            </p>
            <h2>What the bill covers</h2>
            <p>
              Look for the order, party size and date. A dinner estimate for two
              doubles the sample price per person.
            </p>
            <h2>Who paid?</h2>
            <p>
              Hosted meals and paid stories should be labeled where you read
              them. All listings and bills in this preview are fictional.
            </p>
          </div>
        </>
      );
    return blank('This page isn’t available.', 'home', 'Discover Metro Manila');
  }
  return (
    <div className={'recs rx-preview rx-page-' + page}>
      <main>{render()}</main>
      <footer>
        Recs preview · Sample places and prices
        <br />
        <a href="#/ethics">Editorial policy</a> · <a href="/">Live directory</a>
      </footer>
      <nav aria-label="Main">
        {tabs.map(([key, title, symbol]) => (
          <a
            key={key}
            href={'#/' + key}
            aria-current={key === tab ? 'page' : undefined}
          >
            <Icon name={symbol} size={22} />
            {title}
          </a>
        ))}
      </nav>
      {notice && (
        <div role="status" className="rx-toast">
          {notice}
        </div>
      )}
      {panel && (
        <Sheet
          title={Array.isArray(panel) ? panel.length + ' nearby spots' : panel}
          close={() => setPanel('')}
        >
          {Array.isArray(panel) ? (
            panel.map((k) => row(k))
          ) : panel === 'Map' ? (
            map(currentMap, 'finder', true)
          ) : panel === 'Filters' ? (
            <FilterForm filters={filters} apply={apply} />
          ) : panel === 'Where to eat' ? (
            ['Metro Manila', ...categories.city[1], ...categories.mall[1]].map(
              (v) => (
                <button
                  className="rx-inline"
                  key={v}
                  onClick={() =>
                    apply(
                      v === 'Metro Manila'
                        ? {}
                        : categories.city[1].includes(v)
                          ? { city: v }
                          : { mall: v },
                    )
                  }
                >
                  {v}
                  <Icon name="next" size={16} />
                </button>
              ),
            )
          ) : panel === 'Share link' ? (
            <input
              aria-label="Copy this link"
              readOnly
              value={manualLink}
              onFocus={(e) => e.target.select()}
            />
          ) : null}
        </Sheet>
      )}
    </div>
  );
}
