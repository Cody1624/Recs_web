import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CityMap, Icon, Sheet, mapBounds } from './ui.jsx';
import { fetchArticles } from '../services/api';
import { photo } from './catalog';

const cards = [
  ['Greenbelt', '?mall=Greenbelt', 'pizza'],
  ['Under ₱200', '?budget=%3C200', 'brunch'],
  ['Makati', '?city=Makati', 'sushi'],
  ['Glorietta', '?mall=Glorietta', 'coffee'],
];
const filterFields = [
  ['mall', 'Mall'],
  ['city', 'City'],
  ['cuisine', 'Cuisine'],
  ['budget', 'Budget band'],
  ['occasion', 'Occasion'],
  ['floor', 'Floor'],
];
const covered = (point) =>
  Array.isArray(point) &&
  point.every(
    (value, i) => value >= mapBounds[0][i] && value <= mapBounds[1][i],
  );

function Row({ spot, number }) {
  const info = [spot.wing || spot.mall || spot.area, spot.floor, spot.city]
    .filter(Boolean)
    .join(' · ');
  return (
    <div className="rx-row">
      <a href={'/restaurant/' + encodeURIComponent(spot.slug)}>
        <div className="rx-live-thumb">
          {spot.image && <img src={spot.image} alt="" loading="lazy" />}
          {number > 0 && <b>{number}</b>}
        </div>
        <div>
          <strong>{spot.name}</strong>
          <p>{info}</p>
          <span>
            {spot.meal_php
              ? '₱' + spot.meal_php.toLocaleString('en-PH') + ' / person'
              : spot.budget
                ? '₱' + spot.budget + ' estimated band'
                : 'Price unavailable'}
          </span>
          <p>{spot.order || spot.cuisines.join(', ')}</p>
        </div>
        <Icon name="next" size={16} />
      </a>
    </div>
  );
}

export default function Directory() {
  const params = new URLSearchParams(location.search);
  const query = params.toString();
  const [data, setData] = useState(null);
  const [articles, setArticles] = useState([]);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [panel, setPanel] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/content-api/discovery/?' + query, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json();
      })
      .then(setData)
      .catch((error) => {
        if (error.name !== 'AbortError') setError(true);
      });
    return () => controller.abort();
  }, [query, retry]);
  useEffect(() => {
    fetchArticles()
      .then((result) => setArticles(result.results.slice(0, 3)))
      .catch(() => {});
  }, []);
  const [locations, ids, results] = useMemo(() => {
    const results = (data?.results || []).filter(
      (spot) => spot.name?.trim() && spot.slug,
    );
    const spots = results.filter((spot) => covered(spot.coords));
    return [
      Object.fromEntries(
        spots.map((spot) => [
          spot.id,
          { ...spot, area: spot.mall || spot.area || spot.city },
        ]),
      ),
      spots.map((spot) => spot.id),
      results,
    ];
  }, [data]);
  const open = useCallback(
    (selected) => {
      if (Array.isArray(selected)) setPanel(selected);
      else
        location.assign(
          '/restaurant/' + encodeURIComponent(locations[selected].slug),
        );
    },
    [locations],
  );
  const map = (expanded) => (
    <CityMap
      {...{ locations, ids, open, expanded }}
      layout="finder"
      onExpand={() => setPanel('Map')}
    />
  );
  const pageLink = (page) => {
    const next = new URLSearchParams(query);
    next.set('page', String(page));
    return '/?' + next;
  };
  return (
    <div className="recs rx-directory">
      <div className="rx-head">
        <a href="/" className="rx-logo">
          recs
        </a>
        <span className="rx-city">
          <Icon name="pin" size={16} /> Metro Manila
        </span>
        <a className="rx-city" href="/download">
          Get the app
        </a>
      </div>
      <main>
        <div className="rx-section">
          <h1>Where to eat</h1>
          <a href="/preview#/lists">
            Guide preview <Icon name="next" size={14} />
          </a>
        </div>
        <div className="rx-rail">
          {cards.map(([name, href, image]) => (
            <a key={name} href={'/' + href}>
              <img src={photo(image)} alt="" />
              <div>
                <strong>{name}</strong>
              </div>
            </a>
          ))}
        </div>
        <form className="rx-live-search" action="/">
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
              Filters
              {filterFields.some(([name]) => params.get(name))
                ? ' · ' +
                  filterFields
                    .map(([name]) => params.get(name))
                    .filter(Boolean)
                    .join(', ')
                : ''}
            </summary>
            <div className="rx-live-facets">
              {filterFields.map(([name, label]) => {
                const options = Object.entries(data?.facets?.[name] || {});
                const value = params.get(name) || '';
                if (!options.length && !value) return null;
                if (value && !options.some(([key]) => key === value))
                  options.unshift([value, 0]);
                return (
                  <label key={name}>
                    {label}
                    <select name={name} aria-label={label} defaultValue={value}>
                      <option value="">All</option>
                      {options.map(([key, count]) => (
                        <option key={key} value={key}>
                          {data?.occasion_labels?.[key] || key} ({count})
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </div>
          </details>
          <div className="rx-live-actions">
            <button className="rx-primary">Search</button>
            {query && <a href="/">Clear filters</a>}
          </div>
        </form>
        {error ? (
          <div role="alert">
            <p>Restaurants couldn’t load.</p>
            <button
              onClick={() => {
                setError(false);
                setRetry(retry + 1);
              }}
            >
              Try again
            </button>
          </div>
        ) : data ? (
          <>
            <div className="rx-section">
              <h2>
                {params.get('mall') ||
                  params.get('city') ||
                  'Browse restaurants'}
              </h2>
              <small>{data.total.toLocaleString()} matches</small>
            </div>
            <div className="rx-results">
              <div className="rx-live-map">
                {ids.length ? map(false) : <p>No map pins on this page.</p>}
              </div>
              <div>
                {results.length ? (
                  results.map((spot) => (
                    <Row
                      key={spot.id}
                      spot={spot}
                      number={ids.indexOf(spot.id) + 1}
                    />
                  ))
                ) : (
                  <p>No results on this page. Try clearing a filter.</p>
                )}
                <div className="rx-live-pager">
                  {data.page > 1 && (
                    <a href={pageLink(data.page - 1)}>Previous</a>
                  )}
                  {data.page * data.page_size < data.total && (
                    <a href={pageLink(data.page + 1)}>Next page</a>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <p role="status">Loading restaurants…</p>
        )}
        <div className="rx-section">
          <h2>Stories</h2>
          <a href="/articles">
            See all <Icon name="next" size={14} />
          </a>
        </div>
        <div className="rx-live-stories">
          {articles.map((article) => (
            <a
              className="rx-story"
              key={article.id}
              href={'/articles/' + encodeURIComponent(article.slug)}
            >
              {article.image && (
                <img src={article.image} alt="" loading="lazy" />
              )}
              <h2>{article.title}</h2>
            </a>
          ))}
        </div>
      </main>
      <footer>
        <a href="/about">About Recs</a> ·{' '}
        <a href="/app-privacy-policy">Privacy</a> ·{' '}
        <a href="/terms-of-service">Terms</a>
      </footer>
      <nav aria-label="Main">
        <a href="/" aria-current="page">
          <Icon name="home" />
          Discover
        </a>
        <a href="/preview#/lists">
          <Icon name="lists" />
          Guides
        </a>
        <a href="/articles">
          <Icon name="book" />
          Stories
        </a>
      </nav>
      {panel && (
        <Sheet
          title={panel === 'Map' ? 'Restaurant map' : 'Nearby restaurants'}
          close={() => setPanel(null)}
        >
          {panel === 'Map'
            ? map(true)
            : panel.map((id) => <Row spot={locations[id]} key={id} />)}
        </Sheet>
      )}
    </div>
  );
}
