import React, { useEffect, useRef, useState } from 'react';
import { CityMap, Icon } from './ui.jsx';

const embedKey = import.meta.env.VITE_GOOGLE_MAPS_EMBED_KEY;
const jsKey = import.meta.env.VITE_GOOGLE_MAPS_JS_KEY;
const mapId = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID;

export function BranchMap({ name, address, coords }) {
  const query = coords?.join(',') || [name, address].filter(Boolean).join(', ');
  const href =
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(query);
  return (
    <div className="branch-map">
      {embedKey && (
        <iframe
          title={'Google map of ' + name}
          loading="lazy"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          src={
            'https://www.google.com/maps/embed/v1/place?' +
            new URLSearchParams({ key: embedKey, q: query, zoom: '17' })
          }
        />
      )}
      <a className="branch-link" href={href} target="_blank" rel="noreferrer">
        <Icon name="map" />
        Open in Google Maps <Icon name="arrow" />
      </a>
    </div>
  );
}

let sdk;
function loadMaps() {
  if (!sdk)
    sdk = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timeout = setTimeout(
        () => reject(Error('Map loading timed out')),
        10000,
      );
      window.recsMapsReady = async () => {
        try {
          const maps = window.google.maps;
          const [{ Map }, { AdvancedMarkerElement }] = await Promise.all([
            maps.importLibrary('maps'),
            maps.importLibrary('marker'),
          ]);
          clearTimeout(timeout);
          resolve({ Map, AdvancedMarkerElement, maps });
        } catch (e) {
          reject(e);
        }
      };
      window.gm_authFailure = () =>
        window.dispatchEvent(new Event('recs-map-failed'));
      script.onerror = reject;
      script.src =
        'https://maps.googleapis.com/maps/api/js?' +
        new URLSearchParams({
          key: jsKey,
          loading: 'async',
          callback: 'recsMapsReady',
          v: 'weekly',
        });
      script.async = true;
      document.head.append(script);
    });
  return sdk;
}

function GoogleMap({ ids, locations, open, expanded, onExpand, onFail }) {
  const container = useRef(null),
    recenter = useRef(null),
    instance = useRef(null);
  useEffect(() => {
    let disposed = false;
    window.addEventListener('recs-map-failed', onFail);
    loadMaps()
      .then(({ Map, AdvancedMarkerElement, maps }) => {
        if (disposed) return;
        const map = new Map(container.current, {
          mapId,
          disableDefaultUI: true,
          zoomControl: expanded,
          gestureHandling: expanded ? 'greedy' : 'cooperative',
          maxZoom: 19,
        });
        instance.current = { map, AdvancedMarkerElement, maps };
        recenter.current?.();
      })
      .catch(() => {
        if (!disposed) onFail();
      });
    return () => {
      disposed = true;
      window.removeEventListener('recs-map-failed', onFail);
      instance.current = null;
    };
  }, [expanded, onFail]);
  useEffect(() => {
    let pins = [],
      idle;
    function clear() {
      for (const pin of pins) pin.map = null;
      pins = [];
    }
    function draw() {
      const { map, maps, AdvancedMarkerElement } = instance.current;
      const projection = map.getProjection();
      if (!projection) return;
      const groups = [];
      for (const [i, id] of ids.entries()) {
        const position = new maps.LatLng(...locations[id].coords);
        const pt = projection.fromLatLngToPoint(position);
        const group = groups.find(
          (g) =>
            Math.hypot(pt.x - g.pt.x, pt.y - g.pt.y) * 2 ** map.getZoom() < 44,
        );
        if (group) group.ids.push(id);
        else groups.push({ pt, position, ids: [id], i });
      }
      clear();
      for (const group of groups) {
        const members = group.ids,
          cluster = members.length > 1;
        const title = cluster
          ? members.length + ' restaurants'
          : locations[members[0]].name;
        const pin = new AdvancedMarkerElement({
          map,
          position: group.position,
          title,
          gmpClickable: true,
        });
        const badge = document.createElement('span');
        badge.className = 'google-badge';
        badge.textContent = cluster
          ? members.length + '×'
          : String(group.i + 1);
        pin.append(badge);
        pin.addEventListener('gmp-click', () =>
          open(cluster ? members : members[0]),
        );
        pins.push(pin);
      }
    }
    function fit() {
      const { map, maps } = instance.current;
      const bounds = new maps.LatLngBounds();
      ids.forEach((id) =>
        bounds.extend(new maps.LatLng(...locations[id].coords)),
      );
      map.fitBounds(bounds, 42);
      idle?.remove();
      idle = map.addListener('idle', draw);
    }
    recenter.current = fit;
    if (instance.current) fit();
    return () => {
      clear();
      idle?.remove();
      recenter.current = null;
    };
  }, [ids, locations, open]);
  return (
    <section
      className={'map' + (expanded ? ' full' : '')}
      aria-label="Restaurant locations"
    >
      <div className="canvas" ref={container} />
      <button
        className="float"
        aria-label={expanded ? 'Recenter map' : 'Expand map'}
        onClick={
          expanded ? () => instance.current && recenter.current?.() : onExpand
        }
      >
        <Icon name={expanded ? 'target' : 'expand'} size={18} />
      </button>
    </section>
  );
}

export function RestaurantMap(props) {
  const [failed, fail] = useState(false);
  const onFail = React.useCallback(() => fail(true), []);
  return jsKey && mapId && !failed ? (
    <GoogleMap {...props} onFail={onFail} />
  ) : (
    <CityMap {...props} />
  );
}
