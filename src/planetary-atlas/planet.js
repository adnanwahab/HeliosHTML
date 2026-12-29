import * as T from 'three';
import { Deck, OrthographicView } from '@deck.gl/core';
import { ScatterplotLayer, SolidPolygonLayer } from '@deck.gl/layers';
import { cities } from './cities.js';

const $ = (id) => document.getElementById(id),
  pi = Math.PI,
  rad = pi / 180;
export const wrap = (x) => ((((x + 180) % 360) + 360) % 360) - 180,
  clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));
export function rng(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
const merc = (lat) => Math.asinh(Math.tan(clamp(lat, -85.05, 85.05) * rad));
export const latFrom = (m) => Math.atan(Math.sinh(m)) / rad;
export const v = { x: 0, y: 0, r: 0, w: 0, h: 0, d: 1, lon: 0, lat: 0, map: false, zoom: 1 };
let sl, cl, sp, cp, cy;
function vec(lon, lat) {
  const a = lon * rad,
    b = lat * rad,
    c = Math.cos(b);
  return [c * Math.sin(a), Math.sin(b), c * Math.cos(a)];
}
export function proj(lon, lat, alt = 0) {
  if (v.map) return [v.x + v.r * wrap(lon - v.lon) * rad, v.y + v.r * (cy - merc(lat) - alt), 1];
  return transform(...vec(lon, lat), alt);
}
function transform(X, Y, Z, alt = 0) {
  const x = X * cl - Z * sl,
    k = Z * cl + X * sl,
    y = Y * cp - k * sp,
    z = k * cp + Y * sp,
    s = v.r * (1 + alt);
  return [v.x + s * x, v.y - s * y, z];
}
export function invert(x, y) {
  const u = (x - v.x) / v.r,
    f = (v.y - y) / v.r;
  if (v.map) return [wrap(v.lon + u / rad), latFrom(cy + f)];
  const g = 1 - u * u - f * f;
  if (g < 0) return null;
  const z = Math.sqrt(g);
  return [wrap(v.lon + Math.atan2(u, z * cp - f * sp) / rad), Math.asin(clamp(f * cp + z * sp, -1, 1)) / rad];
}
let renderer,
  scene,
  cam,
  globe,
  deck,
  map,
  ready = false,
  points = [],
  hexes,
  images,
  verts,
  mesh,
  uniforms,
  star;
const buf = $('back').getContext('2d'),
  ctx = $('effects').getContext('2d');
const getImg = async (url) => {
  let a = new Image();
  a.src = url;
  await a.decode();
  return a;
};
const css = (el, styles) => Object.assign(el.style, styles);
function initGL() {
  const screen = $('earth'),
    gl = screen.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) return;
  try {
    renderer = new T.WebGLRenderer({ canvas: screen, context: gl, alpha: true, antialias: true });
    renderer.setClearColor(0, 0);
    scene = new T.Scene();
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 200);
    cam.position.z = 50;
    const [base, lights] = images.map((img) => {
      const t = new T.Texture(img);
      t.wrapS = T.RepeatWrapping;
      t.needsUpdate = true;
      t.minFilter = T.LinearMipmapLinearFilter;
      return t;
    });
    uniforms = {
      base: { value: base },
      lights: { value: lights },
      pop: { value: 1 },
      planar: { value: 0 },
      eye: { value: new T.Vector2() },
    };
    const surface = new T.ShaderMaterial({
      uniforms,
      vertexShader: `
 varying vec2 p;
 void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,
      fragmentShader: `
 uniform sampler2D base,lights;
 uniform vec2 eye;
 uniform float pop, planar;
 varying vec2 p;
 void main(){
 float lon,lat;
 float z=1.;
 if(planar>.5){
   lon=eye.x+p.x;
   lat=atan(sinh(p.y+asinh(tan(eye.y))));
 }else{
   float q=1.-dot(p,p);if(q<0.)discard;
   z=sqrt(q);float c=cos(eye.y),s=sin(eye.y);
   lon=eye.x+atan(p.x,z*c-p.y*s);lat=asin(clamp(p.y*c+z*s,-1.,1.));
 }
 vec2 uv=vec2(lon/6.2831853+.5,lat/3.14159265+.5);
 vec3 b=texture2D(base,uv).rgb;
 vec3 l=texture2D(lights,uv).rgb;
 float lum=dot(l,vec3(.23,.57,.2));
 vec3 col=b*(.78+.42*z)+mix(l,l*vec3(.78,1.18,.98),.8)*pop*(.5+.67*lum);
 if(planar<.5){
   float day=clamp(.8+p.y*.28-p.x*.32,.36,1.3);
   float r=1.-z;
   col+=day*(vec3(.025,.20,.42)*pow(r,1.6)+vec3(.14,.53,.74)*pow(r,6.)+vec3(.68,.94,1.)*pow(r,21.));
 }
 gl_FragColor=vec4(col,1.);
 }`,
    });
    globe = new T.Mesh(new T.PlaneGeometry(2, 2), surface);
    scene.add(globe);
    const mat = new T.MeshLambertMaterial({
      transparent: true,
      color: 0x84ffb9,
      emissive: 0x083424,
      flatShading: true,
    });
    mesh = new T.InstancedMesh(new T.BoxGeometry(0.007, 0.007, 1), mat, 3600);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    const sun = new T.DirectionalLight(0xe1fffa, 2.3);
    sun.position.set(-5, 4, 3);
    scene.add(sun, new T.AmbientLight(0x9edaff, 0.96));
    const dot = new T.BufferGeometry();
    dot.setAttribute('position', new T.BufferAttribute(new Float32Array(4500 * 3), 3));
    const pointCanvas = document.createElement('canvas');
    pointCanvas.width = pointCanvas.height = 32;
    const brush = pointCanvas.getContext('2d'),
      g = brush.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'white');
    g.addColorStop(0.27, '#ffebfede');
    g.addColorStop(0.53, '#f751b844');
    g.addColorStop(1, '#e441aa00');
    brush.fillStyle = g;
    brush.fillRect(0, 0, 32, 32);
    star = new T.Points(
      dot,
      new T.PointsMaterial({
        map: new T.CanvasTexture(pointCanvas),
        size: 2,
        color: 0xff8bdb,
        transparent: true,
        blending: T.AdditiveBlending,
        sizeAttenuation: false,
        depthWrite: false,
      }),
    );
    star.frustumCulled = false;
    scene.add(star);
  } catch (e) {
    console.warn(e);
    renderer = null;
    screen.hidden = true;
  }
  if (renderer) {
    try {
      deck = new Deck({
        canvas: $('deck'),
        width: null,
        height: null,
        views: new OrthographicView({ id: 'shared', flipY: true }),
        viewState: { target: [0, 0, 0], zoom: 0 },
        controller: false,
        useDevicePixels: Math.min(2, devicePixelRatio),
        onError: (e) => {
          console.warn(e);
          deck = null;
          $('deck').hidden = true;
          v.force = true;
        },
      });
    } catch (e) {
      deck = null;
    }
  }
}
export async function init() {
  [images, verts, hexes] = await Promise.all([
    Promise.all(['base.webp', 'lights.webp'].map(getImg)),
    fetch('places.bin')
      .then((r) => r.arrayBuffer())
      .then((d) => new Uint16Array(d)),
    fetch('hex.json').then((r) => r.json()),
  ]);
  for (let i = 0; i < verts.length; i += 3) {
    const lon = (verts[i] * 360) / 65535 - 180,
      lat = (verts[i + 1] * 180) / 65535 - 90;
    points.push({ lon, lat, vec: vec(lon, lat), s: clamp((verts[i + 2] / 2048 - 9) * 0.08, 0.04, 1.2) });
  }
  initGL();
  ready = true;
  resize();
}
export function mode() {
  return renderer ? 'Three.js · ' + (deck ? 'deck.gl' : 'Canvas') : 'Canvas 2D';
}
function setCanvas(canvas) {
  canvas.width = Math.round(v.w * v.d);
  canvas.height = Math.round(v.h * v.d);
  const c = canvas.getContext('2d');
  c.scale(v.d, v.d);
  return c;
}
export function resize() {
  v.w = innerWidth;
  v.h = innerHeight;
  v.d = Math.min(2, Math.max(1.25, devicePixelRatio));
  const c = setCanvas($('stars')),
    random = rng(397);
  for (let i = 0; i < v.w * v.h * 0.00175; i++) {
    const x = random() * v.w,
      y = random() * v.h,
      r = 0.24 + random() ** 4 * 0.95;
    c.fillStyle = 'rgba(183,218,255,' + (0.16 + random() ** 2 * 0.6) + ')';
    if (r > 1.06) {
      c.shadowBlur = 5;
      c.shadowColor = '#81dcff';
    } else c.shadowBlur = 0;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * pi);
    c.fill();
  }
  setCanvas($('back'));
  setCanvas($('effects'));
  renderer?.setPixelRatio(v.d);
  renderer?.setSize(v.w, v.h, false);
  deck?.setProps({ width: v.w, height: v.h });
  map?.resize();
  v.force = true;
}
let atlasPixels;
function pixels(img) {
  const a = document.createElement('canvas');
  a.width = img.width;
  a.height = img.height;
  const b = a.getContext('2d', { willReadFrequently: true });
  b.drawImage(img, 0, 0);
  return b.getImageData(0, 0, a.width, a.height).data;
}
// Software globe. Reproject only when the view changes.
function software(pop, moving) {
  atlasPixels ??= images.map(pixels);
  const [b, l] = atlasPixels,
    s = moving ? 0.64 : v.d;
  const x0 = Math.floor(v.map ? 0 : Math.max(0, v.x - v.r)),
    y0 = Math.floor(v.map ? 0 : Math.max(0, v.y - v.r));
  const w = Math.ceil(((v.map ? v.w : Math.min(v.w, v.x + v.r)) - x0) * s),
    h = Math.ceil(((v.map ? v.h : Math.min(v.h, v.y + v.r)) - y0) * s);
  const temp = document.createElement('canvas');
  temp.width = w;
  temp.height = h;
  const t = temp.getContext('2d');
  const im = t.createImageData(w, h),
    a = im.data;
  for (let j = 0; j < h; j++) {
    const y = (v.y - y0 - j / s) / v.r;
    for (let i = 0; i < w; i++) {
      const x = (i / s + x0 - v.x) / v.r;
      let z = 1,
        lon,
        lat;
      if (v.map) {
        lon = v.lon * rad + x;
        lat = Math.atan(Math.sinh(cy + y));
      } else {
        let q = 1 - x * x - y * y;
        if (q < 0) continue;
        z = Math.sqrt(q);
        lon = v.lon * rad + Math.atan2(x, z * cp - y * sp);
        lat = Math.asin(clamp(y * cp + z * sp, -1, 1));
      }
      const k = 4 * ((((1024 - (lat * 2048) / pi) | 0) & 2047) * 4096 + (((2048 + (lon * 2048) / pi) | 0) & 4095)),
        n = (j * w + i) * 4,
        m = 0.78 + 0.42 * z,
        popF = pop * (0.51 + (0.62 * l[k + 1]) / 255);
      const r = 1 - z,
        u = clamp(0.8 + y * 0.28 - x * 0.32, 0.36, 1.3),
        f = u * r ** 1.6,
        g = u * r ** 6,
        e = u * r ** 21;
      a[n] = m * b[k] + l[k] * popF * 0.83 + 6 * f + 36 * g + 170 * e;
      a[n + 1] = m * b[k + 1] + l[k + 1] * popF * 1.14 + 51 * f + 135 * g + 235 * e;
      a[n + 2] = m * b[k + 2] + l[k + 2] * popF + 108 * f + 185 * g + 250 * e;
      a[n + 3] = 255;
    }
  }
  t.putImageData(im, 0, 0);
  buf.drawImage(temp, x0, y0, w / s, h / s);
}
let mapPending = false;
async function loadMap() {
  if (mapPending || map || !renderer) return;
  mapPending = true;
  try {
    const { Map } = await import('maplibre-gl');
    map = new Map({
      container: 'map',
      interactive: false,
      attributionControl: false,
      style: {
        version: 8,
        sources: { countries: { type: 'geojson', data: new URL('borders.json', document.baseURI).href } },
        layers: [
          {
            id: 'lines',
            type: 'line',
            source: 'countries',
            paint: { 'line-color': '#70c7ed', 'line-opacity': 0.38, 'line-width': 0.7 },
          },
        ],
      },
      center: [v.lon, v.lat],
      zoom: Math.log2((v.r * 2 * pi) / 512),
      minZoom: -2,
      maxZoom: 12,
    });
    map.on('load', () => {
      v.force = true;
    });
  } catch (e) {
    console.warn('Vector basemap unavailable', e);
  }
}
function buildings(year, op) {
  if (mesh) mesh.visible = op > 0.001;
  if (op < 0.001) return;
  const n = new T.Vector3(),
    d = new T.Object3D(),
    z = new T.Vector3(0, 0, 1);
  const amount = 1250 + Math.round(year * 2200);
  let count = 0;
  for (let i = 0; i < amount; i++) {
    const p = points[i],
      a = proj(p.lon, p.lat);
    if (a[2] < 0.08 || off(a)) continue;
    const height = (0.01 + 0.14 * Math.pow(p.s, 3) * (0.3 + year * 0.7)) * (0.33 + 0.67 * Math.sin(i * 15) ** 2);
    if (mesh) {
      if (v.map) n.set(0.28, 0.85, 0.4).normalize();
      else n.set((a[0] - v.x) / v.r, (v.y - a[1]) / v.r, a[2]);
      d.position.set((a[0] - v.x) / v.r, (v.y - a[1]) / v.r, 0.004).addScaledVector(n, height * 0.5);
      d.scale.set(1, 1, height);
      d.quaternion.setFromUnitVectors(z, n);
      d.updateMatrix();
      mesh.setMatrixAt(count++, d.matrix);
    } else {
      const e = v.map ? [a[0] + height * v.r * 0.27, a[1] - height * v.r] : proj(p.lon, p.lat, height);
      buf.globalAlpha = op;
      buf.strokeStyle = '#48dd95';
      buf.lineWidth = clamp(0.006 * v.r, 1, 8);
      buf.beginPath();
      buf.moveTo(a[0], a[1]);
      buf.lineTo(e[0], e[1]);
      buf.stroke();
      circle(buf, e, 1.3, '#c9ffe1');
    }
  }
  if (mesh) {
    mesh.count = count;
    mesh.material.opacity = op;
    mesh.instanceMatrix.needsUpdate = true;
  }
  buf.globalAlpha = 1;
}
function off(a, pad = 5) {
  return a[0] < -pad || a[0] > v.w + pad || a[1] < -pad || a[1] > v.h + pad;
}
function circle(c, a, r, col) {
  c.beginPath();
  c.arc(a[0], a[1], r, 0, pi * 2);
  c.fillStyle = col;
  c.fill();
}
function poly(c, path, fill, stroke, lw) {
  c.beginPath();
  for (let p of path) c.lineTo(p[0], p[1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = stroke;
  c.lineWidth = lw;
  c.stroke();
}
function layers(t, op, moving) {
  const list = [],
    shared = { parameters: { depthCompare: 'always', depthWriteEnabled: false } };
  if (op[0] > 0.002) {
    const data = [],
      max = moving ? 7500 : Math.min(points.length, 36000 * v.zoom);
    for (let i = 0; i < max; i++) {
      const p = points[i],
        a = v.map ? proj(p.lon, p.lat) : transform(...p.vec);
      if (a[2] < 0.1 || off(a)) continue;
      const r = (0.22 + 0.66 * p.s) * Math.min(2.6, v.zoom ** 0.52) * (0.82 + 0.5 * t);
      if (deck) data.push({ a, r });
      else {
        buf.globalAlpha = clamp(op[0] * (0.22 + 0.5 * p.s));
        circle(buf, a, r, '#96fbff');
      }
    }
    if (deck)
      list.push(
        new ScatterplotLayer({
          ...shared,
          id: 'people',
          data,
          getPosition: (d) => d.a,
          getRadius: (d) => d.r,
          radiusUnits: 'pixels',
          getFillColor: [167, 254, 255, 174],
          opacity: op[0],
        }),
      );
  }
  if (op[1] > 0.002) {
    const data = [];
    for (let i = 0; i < hexes.length; i++) {
      const h = hexes[i],
        a = proj(h[0], h[1]);
      if (a[2] < 0.09 || off(a, v.r * 0.05)) continue;
      const path = [];
      let skip = false;
      for (let j = 3; j < h.length; j += 2) {
        const b = proj(h[j], h[j + 1]);
        if (Math.abs(b[0] - a[0]) > v.r * 2) skip = true;
        path.push([a[0] + (b[0] - a[0]) * 0.91, a[1] + (b[1] - a[1]) * 0.91]);
      }
      if (skip) continue;
      const score = clamp(
        0.46 + 0.23 * Math.cos(h[0] * 0.1 + h[1] * 0.14 + t * 4) + 0.22 * Math.sin(i * 6) + 0.18 * t,
      );
      const color = [
        Math.round(62 + 163 * score),
        Math.round(46 + 138 * score),
        Math.round(139 + 116 * score),
        Math.round(152 + 103 * score),
      ];
      if (deck) data.push({ path, color });
      else {
        buf.globalAlpha = (op[1] * color[3]) / 255;
        poly(buf, path, 'rgb(' + color.slice(0, 3) + ')', '#dfcaff88', 0.4);
      }
    }
    if (deck)
      list.push(
        new SolidPolygonLayer({
          ...shared,
          id: 'support',
          data,
          getPolygon: (d) => d.path,
          getFillColor: (d) => d.color,
          opacity: op[1],
          positionFormat: 'XY',
        }),
      );
  }
  buf.globalAlpha = 1;
  if (deck) deck.setProps({ layers: list, viewState: { target: [v.w / 2, v.h / 2, 0], zoom: 0 } });
}
const links = [
  [1, 2],
  [1, 9],
  [1, 32],
  [1, 5],
  [1, 8],
  [1, 0],
  [1, 19],
  [0, 51],
  [0, 35],
  [8, 24],
  [24, 5],
  [2, 51],
  [2, 13],
  [2, 4],
  [2, 33],
  [2, 40],
  [9, 12],
  [9, 14],
  [9, 32],
  [12, 4],
  [12, 40],
  [12, 10],
  [4, 5],
  [4, 29],
  [4, 10],
  [5, 18],
  [5, 28],
  [5, 34],
  [10, 28],
  [10, 14],
  [10, 40],
  [13, 6],
  [13, 15],
  [13, 36],
  [40, 6],
  [40, 43],
  [6, 17],
  [6, 15],
  [6, 3],
  [14, 43],
  [11, 15],
  [16, 7],
  [3, 7],
  [3, 21],
  [3, 23],
  [3, 45],
  [21, 7],
  [21, 8],
  [21, 1],
  [19, 44],
  [23, 20],
  [17, 46],
  [16, 45],
  [46, 44],
  [43, 7],
  [47, 19],
  [17, 3],
  [29, 7],
  [35, 39],
  [38, 13],
  [37, 38],
  [18, 26],
  [25, 24],
  [27, 31],
  [30, 42],
  [50, 31],
  [48, 47],
  [41, 49],
];
const geo = links.map(([a, b], i) => {
  const s = cities[a],
    e = cities[b],
    A = vec(s.lon, s.lat),
    B = vec(e.lon, e.lat);
  const ang = Math.acos(
    clamp(
      A.reduce((n, k, j) => n + k * B[j], 0),
      -1,
      1,
    ),
  );
  return Array.from({ length: 81 }, (_, j) => {
    const f = j / 80,
      u = Math.sin((1 - f) * ang) / Math.sin(ang),
      w = Math.sin(f * ang) / Math.sin(ang),
      h = Math.sin(f * pi) * ang * (0.12 + 0.1 * Math.cos(i) ** 2);
    const [x, y, z] = A.map((q, k) => u * q + w * B[k]);
    return { x, y, z, h, lon: Math.atan2(x, z) / rad, lat: Math.asin(y) / rad };
  });
});
let routes = [];
function makeRoutes() {
  routes = geo.map((line, i) =>
    line.map(({ x, y, z, h, lon, lat }) => {
      const p = v.map ? proj(lon, lat, h) : transform(x, y, z, h);
      return p[2] >= 0 || (1 + h) ** 2 * (1 - p[2] ** 2) > 1 ? p : null;
    }),
  );
}
function trail(c, line, start, end, color, size) {
  c.lineWidth = size;
  c.strokeStyle = color;
  c.beginPath();
  let prev;
  for (let j = start; j <= end; j++) {
    const a = line[j];
    if (!a) {
      prev = null;
      continue;
    }
    if (!prev || Math.abs(a[0] - prev[0]) > v.r * 0.8) c.moveTo(a[0], a[1]);
    else c.lineTo(a[0], a[1]);
    prev = a;
  }
  c.stroke();
}
function signals(time, t, op) {
  if (star) star.visible = op > 0.005;
  if (op < 0.005) return;
  let ct = 0;
  for (let i = 0; i < routes.length; i++) {
    const line = routes[i];
    ctx.globalAlpha = 0.37 * op;
    trail(ctx, line, 0, 80, '#ff79d9', 1.4);
    for (let k = 0; k < 38 + t * 25; k++) {
      const f = (time * (0.06 + 0.025 * Math.sin(i)) + i * 2.38 + k * 72.023) % 1,
        p = line[Math.floor(f * 80)];
      if (!p) continue;
      const s = (1 + Math.sin(f * pi) * 9) * v.zoom ** 0.42,
        x = p[0] + Math.sin(i * k + time) * s,
        y = p[1] + Math.cos(k * 17 + time) * s;
      if (star) {
        star.geometry.attributes.position.setXYZ(ct++, (x - v.x) / v.r, (v.y - y) / v.r, 0.5);
      } else {
        ctx.globalAlpha = op * (0.3 + 0.65 * Math.cos(k) ** 2);
        circle(ctx, [x, y], 1.5, '#ff91e3');
      }
    }
  }
  if (star) {
    star.geometry.setDrawRange(0, ct);
    star.geometry.attributes.position.needsUpdate = true;
    star.material.opacity = op;
    star.material.size = 5.3 * v.d;
  }
}
function movement(time, t, op) {
  if (op < 0.005) return;
  const n = Math.round(46 + t * 12);
  for (let i = 0; i < n; i++) {
    const line = routes[i],
      j = Math.floor(((time * (0.079 + 0.05 * Math.sin(i) ** 2) + i * 0.739) % 1) * 81);
    if (!line[0] && !line[80]) continue;
    ctx.globalAlpha = op * (0.39 + 0.29 * Math.sin(i) ** 2);
    trail(ctx, line, 0, 80, '#ffac53', 1.05);
    if (!line[j]) continue;
    ctx.globalAlpha = 0.8 * op;
    trail(ctx, line, Math.max(0, j - 9), j, '#ffc46c', 1.4);
    ctx.globalAlpha = op;
    circle(ctx, line[j], 3.7, '#ff8c343d');
    circle(ctx, line[j], 1.55, '#fff6ce');
  }
}
function cityDots(time, op, focus) {
  for (const [i, city] of cities.entries()) {
    const a = city.screen;
    if (!a || a[2] < 0.08 || off(a)) continue;
    const high = i === focus,
      sz = high ? 5 : city.label ? 3 : 1.9;
    const col = high ? '#ffe784' : op[3] > 0.35 ? '#ffb66c' : '#a6f7ff';
    ctx.globalAlpha = 0.28;
    circle(ctx, a, sz * 2.4, col);
    ctx.globalAlpha = 1;
    circle(ctx, a, sz, col);
    circle(ctx, a, sz * 0.61, '#fff');
    if (city.label || high) {
      let k = (time * 0.38 + i * 0.387) % 1;
      ctx.globalAlpha = (1 - k) * 0.84;
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.arc(a[0], a[1], sz * 1.2 + 10 * k, 0, pi * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}
let prevThoughts = false;
export function render(state, dirty, moving, time, onLabels) {
  if (!ready) return;
  const { lon, lat, map: flat, year, zoom, op, focus } = state,
    t = (year - 2026) / 24;
  dirty = dirty || v.force;
  v.force = false;
  if (dirty) {
    Object.assign(v, { lon, lat, map: flat, zoom });
    v.x = v.w * 0.51;
    v.y = v.h * 0.44;
    const compact = v.w < 760;
    if (compact) {
      v.y = v.h * 0.465;
      v.x = v.w * 0.5;
    }
    v.r = flat
      ? Math.max(v.w / (2 * pi), v.h / (2 * pi)) * zoom
      : Math.min(v.w * (compact ? 0.44 : 0.312), v.h * (compact ? 0.31 : 0.372)) * zoom;
    if (!flat && !compact && v.h < 870) v.y = v.h * 0.425;
    if (!flat && compact && v.h < 710) v.y = v.h * 0.45;
    sl = Math.sin(lon * rad);
    cl = Math.cos(lon * rad);
    sp = Math.sin(lat * rad);
    cp = Math.cos(lat * rad);
    cy = merc(lat);
    css($('halo'), {
      width: 2 * v.r + 'px',
      height: 2 * v.r + 'px',
      left: v.x + 'px',
      top: v.y + 'px',
      display: flat ? 'none' : 'block',
    });
    $('map').style.opacity = flat ? '1' : '0';
    if (flat) {
      loadMap();
      if (map)
        map.jumpTo({
          center: [lon, lat],
          zoom: Math.log2((2 * pi * v.r) / 512),
          padding: { top: 0, bottom: Math.round(v.h - 2 * v.y), left: Math.round(v.x * 2 - v.w), right: 0 },
        });
    }
    buf.clearRect(0, 0, v.w, v.h);
    const intensity = op[0] * (0.82 + 0.35 * t);
    if (renderer) {
      cam.left = -v.x / v.r;
      cam.right = (v.w - v.x) / v.r;
      cam.top = v.y / v.r;
      cam.bottom = (v.y - v.h) / v.r;
      cam.updateProjectionMatrix();
      uniforms.pop.value = intensity;
      uniforms.eye.value.set(lon * rad, lat * rad);
      uniforms.planar.value = flat ? 1 : 0;
      // The same normalized coordinates feed the globe shader and the overlay layers.
      const side = flat ? Math.max(v.w, v.h) / v.r : 1;
      if (globe.geometry.parameters.width !== side * 2) {
        globe.geometry.dispose();
        globe.geometry = new T.PlaneGeometry(2 * side, 2 * side);
      }
    } else software(intensity, moving);
    layers(t, op, moving);
    buildings(t, op[4]);
    makeRoutes();
    cities.forEach((c) => (c.screen = proj(c.lon, c.lat)));
    onLabels();
  }
  ctx.clearRect(0, 0, v.w, v.h);
  signals(time, t, op[2]);
  movement(time, t, op[3]);
  cityDots(time, op, focus);
  if (state.spread != null) {
    for (let c of cities) {
      const a = c.screen;
      if (!a || a[2] < 0.08 || off(a)) continue;
      const r = 5 + Math.sqrt(c.pop) * 3.7;
      ctx.beginPath();
      ctx.arc(a[0], a[1], r, 0, pi * 2);
      ctx.strokeStyle = '#294158';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(a[0], a[1], r, -pi / 2, t * state.spread * pi * 2 - pi / 2);
      ctx.strokeStyle = '#75ffc7';
      ctx.stroke();
    }
  }

  if (renderer && (dirty || op[2] > 0.005 || prevThoughts)) renderer.render(scene, cam);
  prevThoughts = op[2] > 0.005;
}
