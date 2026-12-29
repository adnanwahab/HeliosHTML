import {
  select,
  line,
  curveMonotoneX,
  area,
  scaleLinear,
  geoContains,
  geoCentroid,
  geoDistance,
  geoArea,
} from 'd3';
import {
  Search,
  Globe,
  Map as MapIcon,
  Bookmark,
  CircleHelp,
  Plus,
  Minus,
  Orbit,
  Maximize,
  Minimize,
  SlidersHorizontal,
  Play,
  Pause,
  GitFork,
  X,
  BookOpen,
  MapPin,
  Trash2,
  Check,
  Save,
  Layers,
  createIcons,
} from 'lucide';
import { init, render, resize, wrap, clamp, v, proj, invert, mode } from './planet.js';
import { thumbnail, district } from './art.js';
import { cities } from './cities.js';
import { simulate, modelNote } from './futures.js';
const $ = (id) => document.getElementById(id),
  El = (tag, cls) => {
    const e = document.createElement(tag);
    e.className = cls;
    return e;
  };
const icons = () =>
  createIcons({
    icons: {
      Search,
      Globe,
      Map: MapIcon,
      Bookmark,
      CircleHelp,
      Plus,
      Minus,
      Orbit,
      Maximize,
      Minimize,
      SlidersHorizontal,
      Play,
      Pause,
      GitFork,
      X,
      BookOpen,
      MapPin,
      Trash2,
      Check,
      Save,
      Layers,
    },
  });
const names = ['Population', 'Consensus', 'Thoughts', 'Movement', 'Future'];
const colors = ['#58e5ff', '#bd94ff', '#ff85cf', '#ffb165', '#6ff3ae'];
const units = [
  'people worldwide',
  'support for local proposals',
  'ideas shared per day',
  'journeys per day',
  'new homes since 2025',
];
const measures = ['Population density', 'Local support', 'Idea exchange', 'Travel volume', 'New construction'];
const gradients = [
  '#0b203c,#075584,#0dabc9,#58edff,#eeffff',
  '#33227c,#825ade,#ecd8ff',
  '#4c255e,#ca52aa,#ffb1e5',
  '#592e28,#d17932,#ffdf90',
  '#0e4039,#20a96f,#adffca',
];
const stats = [
  (t) => 8.3 + 0.071 * t - 0.00068 * t * t,
  (t) => 57.2 + 0.51 * t + Math.sin(t * 0.57) * 2.1,
  (t) => 2.48 + 0.095 * t + 0.31 * Math.sin(t * 0.92) + 0.002 * t * t,
  (t) => 36.2 + 0.63 * t + 0.9 * Math.sin(t * 0.68),
  (t) => 18.3 + 18.45 * t + 0.15 * t * t,
];
let regions = [];
fetch('regions.json')
  .then((res) => res.json())
  .then((all) => {
    regions = all;
  })
  .catch(() => {});
const initial = {
  lon: 15,
  lat: 22,
  zoom: 1,
  map: false,
  year: 2026,
  active: [true, false, false, true, false],
  alpha: [1, 0.94, 1, 0.91, 1],
  primary: 0,
};
const state = { ...structuredClone(initial), focus: -1, op: [1, 0, 0, 0.91, 0] };
let dirty = true,
  playing = false,
  speed = 1,
  spinning = false,
  tween = null,
  time = 0,
  timer = 0,
  last = 0,
  modal = '',
  selected = 0,
  step = 0,
  run = 55,
  hover = -1,
  press = null,
  pinch = null,
  saveTimer,
  still = true,
  frameId = 0;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function notice(msg) {
  clearTimeout(saveTimer);
  $('toast').textContent = msg;
  $('toast').hidden = false;
  saveTimer = setTimeout(() => ($('toast').hidden = true), 2300);
}
function graph() {
  const i = state.primary,
    k = state.year - 2026,
    f = stats[i],
    n = f(k),
    c = colors[i];
  document.documentElement.style.setProperty('--ac', c);
  $('title').textContent = names[i];
  $('unit').textContent = units[i];
  $('number').textContent = n.toFixed(i === 0 || i === 2 ? 2 : 1) + ['B', '%', 'B', 'M', 'M'][i];
  const d = i === 4 ? n - f(k - 1) : (n / f(k - 1) - 1) * 100;
  $('change').textContent = (d >= 0 ? '+' : '') + (i === 4 ? (n - f(k - 1)).toFixed(1) + 'M' : d.toFixed(1) + '%');
  $('change').style.color = d >= 0 ? '#63e6ae' : '#ff9979';
  $('change').title = 'Change since last year';
  $('measure').textContent = measures[i];
  $('scale').style.background = 'linear-gradient(to right,' + gradients[i] + ')';
  $('lo').textContent = i === 1 ? '0%' : 'Low';
  $('hi').textContent = i === 1 ? '100%' : 'High';
  const data = Array.from({ length: 25 }, (_, k) => f(k));
  const svg = select('#chart')
    .html('')
    .append('svg')
    .attr('viewBox', '0 0 240 85')
    .attr('aria-label', 'Simulated trend from 2026 to 2050');
  const x = scaleLinear([0, 24], [5, 235]),
    y = scaleLinear([Math.min(...data), Math.max(...data)], [54, 7]);
  const grad = svg
    .append('defs')
    .append('linearGradient')
    .attr('id', 'fade')
    .attr('x1', 0)
    .attr('y1', 0)
    .attr('x2', 0)
    .attr('y2', 1);
  grad.append('stop').attr('offset', '0%').attr('stop-color', c).attr('stop-opacity', 0.27);
  grad.append('stop').attr('offset', '100%').attr('stop-color', c).attr('stop-opacity', 0);
  const val = (d, j) => x(j);
  for (let j of [8, 33, 58])
    svg
      .append('path')
      .attr('d', 'M5 ' + j + 'h230')
      .attr('stroke', '#53657d70')
      .attr('stroke-dasharray', '2 4');
  svg
    .append('path')
    .attr(
      'd',
      area()
        .x(val)
        .y0(61)
        .y1((d) => y(d))
        .curve(curveMonotoneX)(data),
    )
    .attr('fill', 'url(#fade)');
  svg
    .append('path')
    .attr(
      'd',
      line()
        .x(val)
        .y((d) => y(d))
        .curve(curveMonotoneX)(data),
    )
    .attr('stroke', c)
    .attr('stroke-width', 1.8)
    .attr('fill', 'none');
  svg
    .append('path')
    .attr('d', 'M' + x(k) + ' ' + y(n) + 'V61')
    .attr('stroke', c);
  for (let r of [7, 3.4])
    svg
      .append('circle')
      .attr('cx', x(k))
      .attr('cy', y(n))
      .attr('r', r)
      .attr('fill', c)
      .attr('opacity', r === 7 ? 0.27 : 1);
  for (let j of [0, 12, 24])
    svg
      .append('text')
      .attr('x', x(j))
      .attr('y', 81)
      .attr('text-anchor', j === 0 ? 'start' : j === 12 ? 'middle' : 'end')
      .text(j + 2026);
}
$('chart').onclick = (e) => {
  const r = $('chart').getBoundingClientRect();
  setYear(2026 + Math.round(clamp((((e.clientX - r.left) / r.width) * 240 - 5) / 230) * 24));
};
function update() {
  for (let [i, btn] of [...$('row').children].entries()) btn.setAttribute('aria-pressed', state.active[i]);
  $('sphere').setAttribute('aria-pressed', !state.map);
  $('flat').setAttribute('aria-pressed', state.map);
  document.body.classList.toggle('planar', state.map);
  graph();
  dirty = true;
  if ($('district')) drawDistrict();
}
function choose(i, multi) {
  if (multi) {
    if (state.active[i] && state.active.filter(Boolean).length === 1) return notice('Keep one layer visible');
    state.active[i] = !state.active[i];
    if (state.active[i]) state.primary = i;
    else if (i === state.primary) state.primary = state.active.indexOf(true);
  } else {
    state.primary = i;
    state.active = names.map((_, j) => i === j);
  }
  if (state.alpha[i] === 0) state.alpha[i] = 1;
  update();
  if (modal === 'mix') mixer();
}
names.forEach((name, i) => {
  const btn = El('button', 'tile');
  btn.innerHTML = '<canvas></canvas><span class="key">' + (i + 1) + '</span><span>' + name + '</span>';
  btn.style.setProperty('--c', colors[i]);
  btn.title = name + ' · Shift-click to combine';
  btn.onclick = (e) => choose(i, e.shiftKey);
  thumbnail(btn.firstChild, i, colors[i]);
  $('row').append(btn);
});
for (let y of [2026, 2030, 2035, 2040, 2045, 2050]) {
  const el = El('span', '');
  el.style.left = ((y - 2026) / 24) * 100 + '%';
  el.textContent = y;
  el.onclick = () => setYear(y);
  $('ticks').append(el);
}
function setYear(y) {
  state.year = y;
  $('scrub').value = y;
  $('year').textContent = y;
  $('time').style.setProperty('--t', ((y - 2026) / 24) * 100 + '%');
  dirty = true;
  graph();
  if ($('district')) drawDistrict();
  if ($('metro')) $('metro').textContent = metro(cities[selected]);
  if ($('reach')) paintRun();
}
function play(value) {
  playing = value;
  timer = 0;
  $('play').innerHTML = '<i data-lucide="' + (playing ? 'pause' : 'play') + '"></i>';
  $('play').setAttribute('aria-label', playing ? 'Pause timeline' : 'Play timeline');
  icons();
  if (playing && state.year === 2050) setYear(2026);
}
$('play').onclick = () => play(!playing);
$('scrub').oninput = (e) => {
  play(false);
  setYear(+e.target.value);
};
$('speed').onclick = () => {
  speed = speed === 4 ? 0.5 : speed * 2;
  $('speed').textContent = speed + '×';
};
function rotate(value) {
  spinning = value;
  $('spin').setAttribute('aria-pressed', value);
}
$('spin').onclick = () => {
  tween = null;
  rotate(!spinning);
};
function fly(lon, lat, zoom, duration = 850) {
  rotate(false);
  tween = {
    from: [state.lon, state.lat, Math.log(state.zoom)],
    to: [state.lon + wrap(lon - state.lon), clamp(lat, -78, 78), Math.log(clamp(zoom, 0.82, 14))],
    start: performance.now(),
    duration: reduced ? 1 : duration,
  };
}
function home() {
  closePanel();
  fly(initial.lon, initial.lat, 1);
}
$('north').onclick = home;
function changeMap(map) {
  state.map = map;
  state.lat = clamp(state.lat, -78, 78);
  update();
}
$('sphere').onclick = () => changeMap(false);
$('flat').onclick = () => changeMap(true);
$('expand').onclick = async () => {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    else await document.exitFullscreen();
  } catch {
    document.body.classList.toggle('cinema');
    notice('Press Esc to restore controls');
  }
};
document.onfullscreenchange = () => {
  $('expand').innerHTML = '<i data-lucide="' + (document.fullscreenElement ? 'minimize' : 'maximize') + '"></i>';
  icons();
};
let labelRects = [];
cities.forEach((c) => {
  const b = El('div', 'city');
  b.textContent = c.name;
  $('labels').append(b);
  c.el = b;
});
function labels() {
  const small = v.w < 760,
    bounds = $('dock').getBoundingClientRect();
  const occupied = [{ x: v.w - (small ? 64 : 110), y: v.h * 0.44 - 143, w: 120, h: 286 }];
  {
    const r = $(
      modal === 'city' || modal === 'futures' || modal === 'country' ? 'panel' : 'stats',
    ).getBoundingClientRect();
    occupied.push({ x: 0, y: r.top, w: r.right, h: r.height });
  }
  labelRects = [];
  let max = small ? 5 : v.zoom < 1.5 ? 8 : 14;
  const order = [
    state.focus,
    2,
    1,
    12,
    4,
    14,
    5,
    10,
    3,
    7,
    40,
    13,
    21,
    18,
    6,
    15,
    8,
    35,
    43,
    28,
    51,
    0,
    38,
    16,
    24,
    33,
    46,
    ...cities.keys(),
  ];
  const seen = new Set();
  for (let i of order) {
    if (i < 0 || seen.has(i)) continue;
    seen.add(i);
    const c = cities[i],
      [x, y, z] = c.screen;
    c.label = false;
    c.el.style.display = 'none';
    if (z < 0.19 || x < 0 || x > v.w || y < (small ? 69 : 80) || y > bounds.top - 9 || labelRects.length >= max)
      continue;
    const width = c.name.length * 7.2 + 18;
    for (let flip of x > v.w * 0.65 ? [true, false] : [false, true]) {
      const a = flip ? x - width - 10 : x + 10,
        b = y - 13;
      if (
        a < 5 ||
        a + width > v.w - 5 ||
        occupied.some((r) => a < r.x + r.w + 11 && a + width > r.x - 11 && b < r.y + r.h + 13 && b + 26 > r.y - 13)
      )
        continue;
      const rect = { x: a, y: b, w: width, h: 26, i };
      occupied.push(rect);
      labelRects.push(rect);
      c.label = true;
      Object.assign(c.el.style, {
        display: 'block',
        left: a + 'px',
        top: y + 'px',
        width: width + 'px',
        textAlign: 'center',
      });
      break;
    }
  }
}
function hit(x, y) {
  let b = labelRects.find((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h);
  if (b) return b.i;
  let best = -1,
    dist = 18;
  cities.forEach(({ screen: p }, i) => {
    if (!p || p[2] < 0.1) return;
    let d = Math.hypot(x - p[0], y - p[1]);
    if (d < dist) {
      dist = d;
      best = i;
    }
  });
  return best;
}
function near(x, y) {
  let best = -1,
    dist = Infinity;
  cities.forEach(({ screen: p }, i) => {
    if (!p || p[2] < 0.1) return;
    let d = Math.hypot(x - p[0], y - p[1]);
    if (d < dist) {
      dist = d;
      best = i;
    }
  });
  return [best, dist];
}
function zoom(f, x = v.x, y = v.y) {
  const p = invert(x, y),
    next = clamp((tween ? Math.exp(tween.to[2]) : state.zoom) * f, 0.82, 14);
  if (next >= 13.98 && state.zoom >= 10 && modal !== 'city') {
    const [i, d] = near(x, y);
    if (i >= 0 && d < 0.28 * v.w) {
      openCity(i, 1);
      return;
    }
  }
  const a = p ? 1 - state.zoom / next : 0;
  fly(state.lon + (p ? wrap(p[0] - state.lon) * a : 0), state.lat + (p ? (p[1] - state.lat) * a : 0), next, 240);
}
$('zin').onclick = () => zoom(1.58);
$('zout').onclick = () => zoom(1 / 1.58);
const surface = $('touch'),
  pointers = new Map();
surface.onwheel = (e) => {
  e.preventDefault();
  zoom(Math.exp(-clamp(e.deltaY, -220, 220) * 0.0024), e.clientX, e.clientY);
};
surface.ondblclick = (e) => {
  if (hit(e.clientX, e.clientY) < 0) zoom(2, e.clientX, e.clientY);
};
surface.onpointerdown = (e) => {
  surface.setPointerCapture(e.pointerId);
  tween = null;
  rotate(false);
  $('tip').hidden = true;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: state.zoom };
    press = null;
    return;
  }
  press = { x: e.clientX, y: e.clientY, lon: state.lon, lat: state.lat, drag: false };
};
surface.onpointermove = (e) => {
  const x = e.clientX,
    y = e.clientY;
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, [x, y]);
  if (pinch && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    state.zoom = clamp((pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1])) / pinch.d, 0.82, 14);
    dirty = true;
    return;
  }
  if (press) {
    const dx = x - press.x,
      dy = y - press.y;
    if (!press.drag && Math.hypot(dx, dy) < 4) return;
    press.drag = true;
    const co = Math.max(0.28, Math.cos((press.lat * Math.PI) / 180));
    state.lon = wrap(press.lon - ((dx / v.r) * 57.296) / (state.map ? 1 : co));
    state.lat = clamp(press.lat + (dy / v.r) * 57.296 * (state.map ? co : 1), -78, 78);
    dirty = true;
    surface.style.cursor = 'grabbing';
  } else {
    const i = hit(x, y);
    surface.style.cursor = i >= 0 ? 'pointer' : 'grab';
    if (hover !== i) {
      cities[hover]?.el.classList.remove('over');
      hover = i;
      cities[i]?.el.classList.add('over');
    }
    $('tip').hidden = i < 0;
    if (i >= 0) {
      $('tip').textContent =
        cities[i].name + ' · ' + (cities[i].pop * (stats[0](state.year - 2026) / 8.3)).toFixed(1) + 'M people';
      $('tip').style.left = Math.max(6, Math.min(v.w - 216, x + 12)) + 'px';
      $('tip').style.top = y - 54 + 'px';
    }
  }
};
surface.onpointerleave = () => {
  $('tip').hidden = true;
  cities[hover]?.el.classList.remove('over');
  hover = -1;
};
surface.onpointerup = (e) => {
  pointers.delete(e.pointerId);
  pinch = null;
  surface.style.cursor = 'grab';
  if (press && !press.drag) {
    const i = hit(e.clientX, e.clientY);
    if (i >= 0) openCity(i);
    else if (modal) closePanel();
    else {
      const [j, d] = near(e.clientX, e.clientY);
      const p = invert(e.clientX, e.clientY);
      const region = p && regions.find((a) => geoContains(a, p));
      if (region) openCountry(region, p);
      else if (d < 36) openCity(j);
      else if (p) fly(...p, Math.max(state.zoom, 1.45), 520);
    }
  }
  press = null;
  dirty = true;
};
surface.onpointercancel = () => {
  press = pinch = null;
  pointers.clear();
  dirty = true;
};
function frame(now) {
  const dt = Math.min(0.125, (now - last) * 0.001);
  last = now;
  time += dt;
  if (tween) {
    const t = clamp((now - tween.start) / tween.duration),
      f = t * t * (3 - 2 * t);
    const [a, b, z] = tween.from.map((x, i) => x + f * (tween.to[i] - x));
    Object.assign(state, { lon: wrap(a), lat: b, zoom: Math.exp(z) });
    dirty = true;
    if (t === 1) tween = null;
  } else if (spinning) {
    state.lon = wrap(state.lon + (dt * 3.5) / state.zoom);
    dirty = true;
  }
  if (playing) {
    timer += dt * speed;
    if (timer >= 1) {
      timer -= 1;
      setYear(Math.min(2050, state.year + 1));
      if (state.year === 2050) play(false);
    }
  }
  for (let i = 0; i < 5; i++) {
    const n = state.active[i] ? state.alpha[i] : 0;
    if (state.op[i] !== n) {
      state.op[i] = reduced || Math.abs(n - state.op[i]) < 0.009 ? n : n + (state.op[i] - n) * Math.exp(-dt * 9);
      dirty = true;
    }
  }
  const moving = !!(tween || press || pinch || spinning);
  if (moving === still) {
    still = !moving;
    dirty = true;
  }
  render(state, dirty, moving, reduced ? 0 : time, labels);
  dirty = false;
  frameId = requestAnimationFrame(frame);
}
window.onresize = () => {
  resize();
  dirty = true;
};
update();
icons();
init()
  .then(() => {
    $('loading').hidden = true;
    frame(performance.now());
  })
  .catch((e) => {
    console.error(e);
    $('loading').textContent = 'Could not load the atlas. Refresh to retry.';
  });

const panel = $('panel'),
  shade = $('shade');
let focusOrigin,
  model = null,
  pinned = -1;
function closePanel() {
  const prev = modal;
  document.body.classList.remove('result');
  modal = '';
  panel.hidden = shade.hidden = true;
  panel.className = '';
  panel.replaceChildren();
  state.focus = -1;
  state.spread = null;
  dirty = true;
  model = null;
  if (prev && focusOrigin?.isConnected) focusOrigin.focus({ preventScroll: true });
}
function show(kind, title, content, wide = false) {
  if (!modal) focusOrigin = document.activeElement;
  document.body.classList.remove('result');
  modal = kind;
  const floating = ['mix', 'city', 'futures', 'country'].includes(kind);
  panel.className =
    (kind === 'city' || kind === 'futures' || kind === 'country' ? 'citypanel ' : '') +
    kind +
    (wide ? ' wide' : '');
  panel.setAttribute('role', floating ? 'region' : 'dialog');
  panel.setAttribute('aria-label', title);
  shade.hidden = floating;
  panel.hidden = false;
  panel.innerHTML =
    '<div class="phead"><h2>' +
    title +
    '</h2><button id="close" aria-label="Close"><i data-lucide="x"></i></button></div><div class="content">' +
    content +
    '</div>';
  if (kind !== 'city' && kind !== 'futures') state.focus = -1;
  if (kind !== 'futures') state.spread = null;
  icons();
  $('close').onclick = closePanel;
  panel.scrollTop = 0;
  dirty = true;
  $('tip').hidden = true;
  if (!floating) $('close').focus({ preventScroll: true });
}
shade.onclick = closePanel;
function mixer() {
  show(
    'mix',
    'Layer mixer',
    '<p class="small">Toggle layers and adjust opacity. Shift-click a layer below to add it to the mix.</p>' +
      names
        .map(
          (
            n,
            i,
          ) => `<div class="mixrow" style="--c:${colors[i]}"><button aria-pressed="${state.active[i]}" data-i="${i}"><b>${state.active[i] ? '<i data-lucide="check"></i>' : ''}</b>${n}</button>
 <input type="range" min="0" max="100" value="${Math.round(state.alpha[i] * 100)}" aria-label="${n} opacity" data-i="${i}"><span>${Math.round(state.alpha[i] * 100)}%</span></div>`,
        )
        .join('') +
      '<button id="resetmix" class="secondary">Restore opening layers</button>',
  );
  panel.querySelectorAll('.mixrow button').forEach((b) => (b.onclick = () => choose(+b.dataset.i, true)));
  panel.querySelectorAll('input').forEach(
    (el) =>
      (el.oninput = () => {
        const i = +el.dataset.i;
        state.alpha[i] = +el.value / 100;
        el.nextElementSibling.textContent = el.value + '%';
        if (!state.active[i] && state.alpha[i] > 0) {
          state.active[i] = true;
          state.primary = i;
          let b = el.previousElementSibling;
          b.setAttribute('aria-pressed', true);
          b.firstChild.innerHTML = '<i data-lucide="check"></i>';
          icons();
          update();
        }
      }),
  );
  $('resetmix').onclick = () => {
    state.active = [...initial.active];
    state.alpha = [...initial.alpha];
    state.primary = 0;
    update();
    mixer();
  };
}
$('mix').onclick = () => (modal === 'mix' ? closePanel() : mixer());
const plain = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
function search() {
  show(
    'searchBox',
    'Explore a city',
    '<input autofocus id="q" type="search" aria-label="City or country" placeholder="Search 52 cities or countries" autocomplete="off"><div id="found"></div>',
  );
  const filter = () => {
    const term = plain($('q').value.trim());
    const dest = $('found');
    dest.replaceChildren();
    cities.forEach((c, i) => {
      if (!plain([c.name, c.area, c.country].join(' ')).includes(term)) return;
      const b = El('button', 'option');
      b.innerHTML =
        '<i data-lucide="map-pin"></i><div>' +
        c.name +
        '<small>' +
        c.country +
        '</small></div><span>' +
        c.area +
        '</span>';
      b.onclick = () => openCity(i);
      dest.append(b);
    });
    if (!dest.childElementCount) dest.textContent = 'No matches. Try another city or country.';
    icons();
  };
  filter();
  $('q').focus();
  $('q').oninput = filter;
  $('q').onkeydown = (e) => {
    if (e.key === 'Enter') $('found').firstElementChild?.click();
    if (e.key === 'ArrowDown') $('found').firstElementChild?.focus();
  };
}
$('search').onclick = search;
const metro = (c) => ((c.pop * stats[0](state.year - 2026)) / 8.3).toFixed(1) + 'M';
function drawDistrict() {
  district($('district'), selected, state.year, colors[state.primary], state.active[4]);
}
const alias = { 'United States of America': 'United States', 'Dem. Rep. Congo': 'DR Congo', Turkey: 'Türkiye' };
function openCountry(region, p) {
  const name = alias[region.properties.name] || region.properties.name;
  const local = cities.filter((c) => c.country === name);
  const nearby = cities
    .filter((c) => c.country !== name)
    .sort((a, b) => geoDistance(p, [a.lon, a.lat]) - geoDistance(p, [b.lon, b.lat]))
    .slice(0, Math.max(0, 4 - local.length));
  const center = geoCentroid(region);
  const target = geoDistance(center, p) > 0.55 ? p : center;
  fly(...target, clamp(0.79 / Math.sqrt(geoArea(region)), 1.9, 5.3));
  const list = (arr) =>
    arr
      .map(
        (c) =>
          '<button class="option" data-city="' +
          cities.indexOf(c) +
          '"><i data-lucide="map-pin"></i><div>' +
          c.name +
          '<small>' +
          c.country +
          '</small></div><span>' +
          c.area +
          '</span></button>',
      )
      .join('');
  show(
    'country',
    name,
    '<div class="location">' +
      (local.length
        ? local.length + ' city ' + (local.length === 1 ? 'story' : 'stories') + ' to explore'
        : 'No city stories here yet') +
      '</div>' +
      list(local) +
      (nearby.length ? '<h3>Nearby stories</h3>' + list(nearby) : '') +
      '<button class="secondary" id="allCities">Search all cities</button>',
  );
  panel.querySelectorAll('[data-city]').forEach((b) => (b.onclick = () => openCity(+b.dataset.city)));
  $('allCities').onclick = search;
}
function openCity(i, stage = 0) {
  selected = i;
  state.focus = i;
  step = stage;
  state.spread = null;
  const c = cities[i];
  fly(c.lon, c.lat, stage === 0 ? 3.1 : stage === 1 ? 5.2 : 6.4);
  const tabs = ['City', 'Area', 'Journal', 'Law'];
  const nav =
    '<div class="tabs">' +
    tabs
      .map((s, j) => '<button data-step="' + j + '" aria-pressed="' + (j === stage) + '">' + s + '</button>')
      .join('') +
    '</div>';
  const person =
    '<div class="person"><span>' +
    c.person
      .split(' ')
      .map((x) => x[0])
      .slice(0, 2)
      .join('') +
    '</span><div>' +
    c.person +
    '<small>' +
    c.job +
    ' · ' +
    c.area +
    '</small></div></div>';
  const art = '<canvas id="district" aria-label="Illustrative neighborhood blocks"></canvas>';
  const content = [
    art +
      '<div class="split"><div><strong id="metro">' +
      metro(c) +
      '</strong><small>Metro residents</small></div><div><strong>' +
      c.area +
      '</strong><small>Featured area</small></div></div>',
    art + '<h3>' + c.area + '</h3>' + person,
    person + '<blockquote>“' + c.entry + '”</blockquote>',
    '<div class="eyebrow">Local proposal</div><h3>' +
      c.law +
      '</h3><p>' +
      c.proposal +
      '</p><p class="small">Goal · ' +
      c.impact +
      '</p>',
  ];
  show(
    'city',
    c.name,
    '<div class="location">' +
      c.country +
      ' · Simulated city story</div>' +
      nav +
      content[stage] +
      '<button class="primary" id="next">' +
      ['Explore ' + c.area, 'Read the journal', 'View proposed law', 'Compare 100 futures'][stage] +
      '</button><button class="textbtn" id="leave">Return to world</button>',
  );
  if ($('district')) drawDistrict();
  panel.querySelectorAll('[data-step]').forEach((el) => (el.onclick = () => openCity(i, +el.dataset.step)));
  $('next').onclick = () => (stage === 3 ? futures(i) : openCity(i, stage + 1));
  $('leave').onclick = () => {
    closePanel();
    fly(c.lon, c.lat, 1);
  };
}
function percent(n) {
  return (n * 100).toFixed(1) + '%';
}
function paintRun() {
  if (!model || !$('reach')) return;
  const t = (state.year - 2026) / 24,
    share = model.runs[run],
    city = cities[selected];
  $('runName').textContent = 'Future ' + (run + 1) + ' of 100';
  $('assumptions').textContent =
    20 + 8 * Math.floor(run / 10) + '% access · ' + (40 + 4.6 * (run % 10)).toFixed(1) + '% participation';
  $('reach').textContent = percent(share);
  $('current').textContent = state.year + ' · ' + percent(share * t) + ' benefiting';
  $('equivalent').textContent =
    'If scaled worldwide by 2050, this share would equal ' +
    (stats[0](24) * share).toFixed(2) +
    ' billion people.';
  $('diff').textContent =
    pinned < 0
      ? 'No policy adds 0%'
      : (share >= model.runs[pinned] ? '+' : '') +
        ((share - model.runs[pinned]) * 100).toFixed(1) +
        ' pts vs future ' +
        (pinned + 1);
  $('pin').textContent = pinned < 0 ? 'Pin for comparison' : 'Unpin future ' + (pinned + 1);
  $('grid')
    .querySelectorAll('button')
    .forEach((el, i) => {
      el.setAttribute('aria-pressed', i === run);
      el.classList.toggle('pin', pinned === i);
    });
  state.spread = share;
  dirty = true;
}
async function futures(i) {
  selected = i;
  state.focus = i;
  pinned = -1;
  model = null;
  const c = cities[i];
  fly(c.lon, c.lat, 1.05);
  show(
    'futures',
    '100 futures',
    '<button id="law" class="link">' +
      c.name +
      ' · ' +
      c.law +
      '</button><p class="small">Choose a square to change access and participation. Brighter squares benefit more residents.</p><div id="scenario">Simulating…</div>',
  );
  $('law').onclick = () => openCity(i, 3);
  const slot = $('scenario'),
    result = await simulate(i + 1);
  if (!slot.isConnected) return;
  model = result;
  slot.innerHTML = `<div class="matrix"><div id="grid"></div><div class="outcome">
 <small id="runName"></small><strong id="reach"></strong><small>benefiting by 2050</small>
 <p id="assumptions"></p><p id="diff"></p></div></div>
 <div class="split"><span id="current"></span><button id="pin"></button></div>
 <p class="small" id="equivalent"></p><button id="restorePanel" class="secondary">Edit assumptions</button><button id="globeRun" class="primary">Show worldwide in 2050</button>
 <details><summary>Model assumptions · ${model.engine}</summary><p class="small">${modelNote} The timeline assumes a linear rollout from 2026. The global estimate applies the selected city's participation rate everywhere. This is a hypothetical illustration.</p></details>`;
  result.runs.forEach((n, j) => {
    const el = El('button', 'cell');
    el.title = 'Future ' + (j + 1) + ' · ' + percent(n) + ' benefiting';
    el.setAttribute('aria-label', el.title);
    el.style.backgroundColor = 'hsl(' + (221 - n * 60) + ' 85% ' + (14 + 73 * n) + '%)';
    el.onclick = () => {
      run = j;
      paintRun();
    };
    $('grid').append(el);
  });
  $('pin').onclick = () => {
    pinned = pinned < 0 ? run : -1;
    paintRun();
  };
  $('globeRun').onclick = () => {
    document.body.classList.add('result');
    play(false);
    setYear(2050);
    state.active = [true, false, false, false, false];
    state.primary = 0;
    state.alpha[0] = 0.62;
    update();
    fly(15, 22, 1);
    notice('Mint rings show simulated coverage at each city');
  };
  $('restorePanel').onclick = () => {
    document.body.classList.remove('result');
    dirty = true;
  };
  paintRun();
}
$('compare').onclick = () => (modal === 'futures' ? closePanel() : futures(selected));
let saved = [];
try {
  saved = JSON.parse(localStorage.getItem('helios-views-v1') || '[]');
} catch {}
function persist() {
  try {
    localStorage.setItem('helios-views-v1', JSON.stringify(saved));
    return true;
  } catch {
    notice('Saved for this session only');
    return false;
  }
}
function views() {
  show(
    'saved',
    'Saved views',
    '<p class="small">Keep a camera position, year and layer mix in this browser.</p><form id="form"><input type="text" id="name" aria-label="View name" maxlength="45" placeholder="Name this view"><button class="primary">Save</button></form><div id="saved"></div><button class="secondary" id="default">Restore opening view</button>',
  );
  $('form').onsubmit = (e) => {
    e.preventDefault();
    const { lon, lat, zoom, map, year, active, alpha, primary } = state;
    saved.unshift({
      label: $('name').value.trim() || names[primary] + ' · ' + year,
      config: structuredClone({ lon, lat, zoom, map, year, active, alpha, primary }),
    });
    if (persist()) notice('View saved');
    views();
  };
  function restore(config) {
    closePanel();
    play(false);
    let { lon, lat, zoom, ...other } = structuredClone(config);
    Object.assign(state, other);
    setYear(other.year);
    update();
    fly(lon, lat, zoom);
  }
  $('default').onclick = () => restore(initial);
  saved.forEach(({ label, config }, j) => {
    const row = El('div', 'saveitem'),
      load = El('button', 'option'),
      del = El('button', 'del');
    load.textContent = label;
    load.onclick = () => restore(config);
    del.innerHTML = '<i data-lucide="trash-2"></i>';
    del.setAttribute('aria-label', 'Remove ' + label);
    del.onclick = () => {
      saved.splice(j, 1);
      persist();
      views();
    };
    row.append(load, del);
    $('saved').append(row);
  });
  icons();
}
$('presets').onclick = views;
function help() {
  show(
    'about',
    'Explore the atlas',
    `<p>Drag to rotate and scroll or pinch to zoom. Select a country to find stories. Choose a city to explore its neighborhood, read a resident’s journal and test a proposed law.</p>
 <div class="shorts"><span>Switch layers</span><kbd>1 – 5</kbd><span>Combine layers</span><kbd>Shift + click</kbd><span>Search cities</span><kbd>/</kbd><span>Play or pause</span><kbd>Space</kbd><span>Reset camera</span><kbd>Home</kbd></div>
 <h3>About the data</h3>
 <p class="small">This is a simulation. Global trends, metro sizes, votes, routes, city blocks and individual stories are illustrative. The badge shows yearly change. Global totals follow example curves independent of the map samples.</p>
 <p class="small">Made with Natural Earth. City lights and dots stylized from <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a> settlement data under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>
 <small>Renderer · ${mode()} · D3</small>`,
  );
}
$('info').onclick = help;
window.onkeydown = (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (!shade.hidden && e.key === 'Tab') {
    const inputs = panel.querySelectorAll('button,a,input,summary'),
      first = inputs[0],
      last = inputs[inputs.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  if (e.key === 'Escape') {
    if (modal) closePanel();
    else document.body.classList.remove('cinema');
    return;
  }
  if (e.ctrlKey || e.altKey || e.metaKey || e.target.matches('input,textarea')) return;
  if (!shade.hidden) return;
  if (/^Digit[12345]$/.test(e.code)) choose(+e.code.slice(-1) - 1, e.shiftKey);
  else if (e.key === '/') {
    e.preventDefault();
    search();
  } else if (e.key === '?') help();
  else if (e.key === 'Home') home();
  else if (e.key === '+' || e.key === '=') zoom(1.5);
  else if (e.key === '-') zoom(1 / 1.5);
  else if (e.code === 'Space') {
    e.preventDefault();
    play(!playing);
  } else if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    const step = 15 / state.zoom;
    fly(
      state.lon + (e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0),
      state.lat + (e.key === 'ArrowDown' ? -step : e.key === 'ArrowUp' ? step : 0),
      state.zoom,
      260,
    );
  }
};
$('sim').onclick = help;
