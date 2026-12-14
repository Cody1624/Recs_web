import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './base.css';
import './recs.css';
const mapBounds = [
  [14.47723421015651, 120.9375],
  [14.647368383896625, 121.1572265625],
];
const mapCredit =
  '© <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a>';

const photo = (name) => '/assets/imagery/' + name + '.webp';
const paths = {
  cycle: 'M20 11a8 8 0 0 0-14-5L3 9m0-6v6h6m-5 4a8 8 0 0 0 14 5l3-3m0 6v-6h-6',
  home: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  lists: 'M6 3h12M4 7h16M3 11h18v10H3zM9 15h6',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0Z',
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16',
  back: 'M20 12H4m7-7-7 7 7 7',
  plus: 'M12 4v16M4 12h16',
  tick: 'M4 12l5 5L20 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',

  filters:
    'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  search: 'M17 17l5 5 M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0',
  save: 'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5z',
  down: 'M6 9l6 6 6-6',
  next: 'M9 6l6 6-6 6',
  close: 'M5 5l14 14M19 5L5 19',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  share: 'M5 12H3v9h18v-9h-2M12 15V2m-5 5 5-5 5 5',
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 1v5m0 12v5M1 12h5m12 0h5',
};
function Icon({ name, size = 21, filled = false }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function Sheet({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}

function CityMap({ ids, open, layout, expanded = false, onExpand, locations }) {
  const ref = useRef(),
    instance = useRef();
  const atlas = layout === 'atlas';
  useEffect(() => {
    const wide = ids.some(
      (id) => !L.latLngBounds(mapBounds).contains(locations[id].coords),
    );
    const map = L.map(ref.current, {
      zoomControl: expanded,
      zoomSnap: 0.1,
      minZoom: wide ? 8 : 11.5,
      maxZoom: 16,
      scrollWheelZoom: false,
      dragging: expanded || !L.Browser.mobile,
      maxBounds: wide ? undefined : mapBounds,
      zoomAnimation: false,
    });
    instance.current = map;
    map.attributionControl.setPrefix(false);
    if (wide || layout === 'finder')
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        zIndex: 2,
        attribution: wide
          ? '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          : '',
      }).addTo(map);
    if (!wide)
      L.imageOverlay('/assets/maps/light.webp', mapBounds, {
        pane: 'tilePane',
        zIndex: 0,
        attribution: mapCredit,
        alt: 'Metro Manila',
      }).addTo(map);
    const coords = ids.map((id) => locations[id].coords);
    function fit() {
      map.invalidateSize();
      map.fitBounds(coords, {
        paddingTopLeft: [atlas ? 45 : 32, atlas ? 92 : 53],
        paddingBottomRight: [atlas ? 49 : 44, 34],
        maxZoom: layout === 'finder' ? 16 : 15,
        animate: false,
      });
    }
    map.fitPicks = fit;
    fit();
    if (layout === 'trail')
      L.polyline(coords, {
        color: '#007462',
        dashArray: '4 7',
        weight: 3,
      }).addTo(map);
    const labels = [];
    const markers = L.layerGroup().addTo(map);
    function drawMarkers() {
      markers.clearLayers();
      labels.length = 0;
      const groups = [];
      ids.forEach((id, i) => {
        const point = map.latLngToLayerPoint(locations[id].coords);
        const nearby =
          (layout === 'finder' || atlas) &&
          groups.find((g) => g.point.distanceTo(point) < (atlas ? 54 : 46));
        if (nearby) nearby.members.push(id);
        else groups.push({ id, i, point, members: [id] });
      });
      groups.forEach(({ id, i, members }) => {
        const p = locations[id];
        const cluster = members.length > 1;
        const sameMall =
          cluster &&
          p.mall &&
          members.every((key) => locations[key].mall === p.mall);
        const title = cluster
          ? members.length + ' spots' + (sameMall ? ' at ' + p.mall : ' nearby')
          : p.name;
        const choose = () => open(cluster ? members : id);
        const pin = document.createElement('div');
        pin.className = 'pin' + (atlas ? ' photo-pin' : '');
        if (atlas)
          pin.style.backgroundImage =
            'url(' + (p.image || photo(p.photo)) + ')';
        if (cluster) pin.classList.add('cluster');
        pin.appendChild(document.createElement('b')).textContent = cluster
          ? members.length + '×'
          : i + 1;
        const label = document.createElement('span');
        label.textContent = cluster ? (sameMall ? p.mall : p.city) : p.area;

        const marker = L.marker(p.coords, {
          title,
          icon: L.divIcon({
            className: 'spot',
            html: pin,
            iconSize: [44, 44],
            iconAnchor: [22, 38],
          }),
        }).addTo(markers);
        const element = marker.getElement();
        if (
          layout === 'finder' &&
          ids.every(
            (key) => locations[key].mall && locations[key].mall === p.mall,
          )
        )
          label.style.display = 'none';
        element.append(label);
        labels.push({ label, element });
        element.setAttribute('aria-label', 'View ' + title);
        marker.on('click', choose);
        element.onkeydown = (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            choose();
          }
        };
      });
    }
    drawMarkers();
    if (layout === 'finder' || atlas) map.on('zoomend', drawMarkers);
    // Place neighborhood names around the pins without covering other targets.
    function positionNames() {
      const bounds = ref.current.getBoundingClientRect();
      const boxes = labels.map(({ element }) =>
        element.getBoundingClientRect(),
      );
      const blocked = [
        ...boxes,
        ref.current.nextElementSibling.getBoundingClientRect(),
      ];
      labels.forEach(({ label }, index) => {
        const box = boxes[index];
        const w = label.offsetWidth,
          h = label.offsetHeight;
        const side = atlas ? 58 : 41;
        label.style.visibility = 'hidden';
        for (const [x, y] of [
          [22 - w / 2, atlas ? 48 : 42],
          [side, 9],
          [44 - side - w, 9],
          [22 - w / 2, atlas ? -42 : -19],
        ]) {
          const left = box.left + x,
            top = box.top + y,
            right = left + w,
            bottom = top + h;
          if (
            left < bounds.left + 3 ||
            top < bounds.top + 3 ||
            right > bounds.right - 3 ||
            bottom > bounds.bottom - 15
          )
            continue;
          if (
            blocked.some(
              (rect) =>
                rect !== box &&
                left < rect.right &&
                right > rect.left &&
                top < rect.bottom &&
                bottom > rect.top,
            )
          )
            continue;
          Object.assign(label.style, {
            left: x + 'px',
            top: y + 'px',
            visibility: 'visible',
          });
          blocked.push({ left, right, top, bottom });
          break;
        }
      });
    }
    map.on('moveend', positionNames);
    const resize = new ResizeObserver(() => {
      fit();
      positionNames();
    });
    resize.observe(ref.current);
    return () => {
      resize.disconnect();
      map.remove();
    };
  }, [ids, layout, expanded, open, locations]);
  return (
    <section
      className={'map' + (expanded ? ' full' : '')}
      aria-label="Restaurant locations"
    >
      <div className="canvas" ref={ref} />
      <button
        className="float"
        aria-label={expanded ? 'Recenter map' : 'Expand map'}
        onClick={expanded ? () => instance.current.fitPicks() : onExpand}
      >
        <Icon name={expanded ? 'target' : 'expand'} size={18} />
      </button>
    </section>
  );
}

export { CityMap, Sheet, Icon, mapBounds };
