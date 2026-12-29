// The dots are 10,000 groups of 100. Geometry is illustrative, not a force simulation.
const field = (() => {
  const canvas = document.querySelector('#field'),
    ctx = canvas.getContext('2d'),
    world = canvas.parentNode,
    memory = document.querySelector('#memory'),
    twopi = 2 * Math.PI,
    N = 10000,
    reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let w,
    h,
    x0,
    y0,
    rx,
    ry,
    r,
    dpr,
    mode = 1,
    last = 0,
    start = -3000,
    playing = true,
    focus = -1;
  let seed = 81203;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
    normal = () => rand() + rand() + rand() + rand() - 2;
  const bg = document.createElement('canvas'),
    b = bg.getContext('2d');
  const colors = ['#b39cff', '#ffb9a4', '#decaff', '#87acff', '#ce8eff', '#ffd495'];
  const dots = Array.from({ length: N }, (_, i) => ({
    q: rand(),
    s: normal(),
    z: normal(),
    u: rand(),
    v: rand(),
    p: rand() * twopi,
    l: rand(),
    m: rand(),
    id: i,
  }));
  const stars = colors.map((c, k) =>
    Array.from({ length: 6 }, (_, j) => {
      const s = document.createElement('canvas');
      s.width = s.height = 40;
      const a = s.getContext('2d'),
        g = a.createRadialGradient(20, 20, 0, 20, 20, 20);
      g.addColorStop(0, j > 3 ? '#fff' : c);
      g.addColorStop(0.15, c);
      g.addColorStop(0.23, c + '68');
      g.addColorStop(0.43, c + '22');
      g.addColorStop(1, c + '00');
      a.fillStyle = g;
      a.fillRect(0, 0, 40, 40);
      return s;
    }),
  );
  function pos(a, d, t = 0) {
    let x = rx * d * Math.cos(a),
      y = ry * d * Math.sin(a);
    return [x, y - 0.155 * x + t * ry];
  }
  function group(i, k) {
    if (k === 1) {
      const a = i * 2.399963;
      return pos(a, 0.58 + 0.46 * (i / 32) ** 0.86);
    }
    if (k === 2) return pos((i * twopi) / 9, 0.87);
    if (k === 3) return pos((i * twopi) / 5 - 0.38, 0.77);
    return [0, 0];
  }
  function targets(k) {
    for (let o of dots) {
      let x,
        y,
        c,
        cl,
        idx = o.id,
        a = o.q * twopi;
      if (k === 0) {
        let d = 0.53 + 0.62 * o.u + 0.07 * o.s;
        [x, y] = pos(a + 0.54 * d, d, 0.05 * o.z);
        c = o.u > 0.87 ? 1 : o.u < 0.18 ? 3 : 0;
      } else if (k === 1) {
        cl = idx % 32;
        let t = cl * 2.399963,
          dist = 0.58 + 0.46 * (cl / 32) ** 0.86;
        let spread = o.v < 0.18 ? 0.29 : 0.075 + 0.065 * o.l;
        [x, y] = pos(t + o.z * spread * 1.6, dist + o.s * spread + 0.05 * o.z, 0.023 * o.z);
        c = [0, 3, 4, 1, 0, 2, 3, 0, 5, 4, 0][cl % 11];
      } else if (k === 2) {
        cl = idx % 9;
        let t = (cl * twopi) / 9;
        let d = o.v < 0.23 ? 0.42 + 0.5 * o.u : 0.9 + 0.105 * o.s;
        [x, y] = pos(t + 0.16 * o.z * d, d);
        c = o.v < 0.23 ? 5 : [3, 0, 4, 1, 3, 4, 2, 0, 3][cl];
      } else {
        cl = idx % 5;
        let center = group(cl, k),
          rr = o.v < 0.2 ? o.u * 0.26 : 0.245 + o.s * 0.065;
        x = center[0] + rx * rr * Math.cos(a);
        y = center[1] + ry * rr * Math.sin(a) - 0.155 * (x - center[0]);
        c = [4, 3, 1, 0, 2][(idx % 7) % 5];
      }
      o.x1 = o.x ?? x;
      o.y1 = o.y ?? y;
      o.x2 = x;
      o.y2 = y;
      o.cl = cl;
      o.color = o.m < 0.18 ? 2 : c;
    }
  }
  function mist(x, y, rad, color, alpha) {
    b.globalAlpha = alpha;
    let g = b.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    b.fillStyle = g;
    b.fillRect(x - rad, y - rad, 2 * rad, 2 * rad);
    b.globalAlpha = 1;
  }
  function paint() {
    seed = 1024;
    bg.width = canvas.width;
    bg.height = canvas.height;
    b.setTransform(dpr, 0, 0, dpr, x0 * dpr, y0 * dpr);
    b.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 1450; i++) {
      let z = rand() ** 4;
      b.globalAlpha = 0.12 + 0.5 * rand();
      b.fillStyle = '#aea5f4';
      b.fillRect((rand() - 0.5) * w, (rand() - 0.45) * h, 0.55 + z, 0.55 + z);
    }
    b.globalAlpha = 1;
    for (let i = 0; i < 66; i++) {
      const t = rand() * twopi,
        p = pos(t, 0.6 + rand() * 0.4);
      mist(...p, ry * (0.22 + rand() * 0.44), i % 4 ? '#6c42d5' : '#5642cf', 0.042);
    }
    const count = [0, 32, 9, 5][mode];
    for (let i = 0; i < count; i++) {
      let [x, y] = group(i, mode);
      mist(
        x,
        y,
        ry * (mode === 1 ? 0.22 : 0.31),
        mode === 1 && [8, 3].includes(i % 11) ? '#f4814b' : '#8943fa',
        0.19,
      );
      for (let j = 0; j < 8; j++) {
        let f = 0.19 + 0.09 * normal(),
          bend = 0.19 * normal();
        b.beginPath();
        b.moveTo(0, 0);
        b.bezierCurveTo(-y * 0.55, x * 0.34, x * 0.83 - y * f, y * 0.83 + x * (f + bend) * 0.5, x, y);
        b.strokeStyle = j % 3 ? '#c1a3ff20' : '#a3c3ff38';
        b.lineWidth = 0.36 + rand() * 0.4;
        b.stroke();
      }
    }
    for (let j = 0; j < 65; j++) {
      b.beginPath();
      let t = rand() * twopi,
        d = 0.45 + rand() * 0.78,
        span = rand() * 3 + 0.3,
        offset = normal() * 0.13;
      for (let i = 0; i <= 80; i++) {
        let u = i / 80,
          a = t + span * u,
          [x, y] = pos(a, d + 0.12 * Math.sin(a * 2 + t), offset * Math.cos(a));
        if (!i) b.moveTo(x, y);
        else b.lineTo(x, y);
      }
      b.lineWidth = 0.35 + rand() * 0.45;
      b.strokeStyle = j % 4 ? '#937bff27' : '#f0a4d83c';
      b.stroke();
    }
    mist(0, 0, r * 1.55, '#9951e7', 0.16);
  }
  function resize() {
    w = world.clientWidth;
    h = world.clientHeight;
    x0 = w / 2;
    y0 = 0.45 * h;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, x0 * dpr, y0 * dpr);
    rx = Math.min(w * 0.4, h * 0.74);
    ry = Math.min((h - (w < 600 ? 135 : 118)) * 0.445, rx * 0.83);
    r = Math.min(rx * 0.33, ry * 0.405, 185);
    if (w < 560) r = Math.min(rx * 0.4, ry * 0.47);
    memory.style.setProperty('--diam', r * 2 + 'px');
    targets(mode);
    start = -3000;
    paint();
    frame(performance.now());
  }
  function frame(now) {
    const t = reduce ? 0 : now * 0.001,
      phi = reduce ? 1 : Math.max(0, Math.min(1, (now - start) / 1250)),
      f = phi * phi * (3 - 2 * phi);
    ctx.clearRect(-x0, -y0, w, h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(bg, -x0, -y0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const c = Math.cos(0.033 * Math.sin(t * 0.29)),
      s = Math.sin(0.033 * Math.sin(t * 0.29));
    const scale = Math.max(0.68, Math.min(1.3, rx / 330));
    for (let o of dots) {
      const x = (o.x = o.x1 + (o.x2 - o.x1) * f),
        y = (o.y = o.y1 + (o.y2 - o.y1) * f);
      const z = t * (0.32 + o.v * 0.58) + o.p;
      const xx = x * c - y * s + Math.sin(z) * 4 * scale,
        yy = x * s + y * c + Math.cos(z) * 4 * scale;
      let j = (o.l ** 4 * 5) | 0,
        sz = scale * (6.3 + j * 2.6);
      ctx.globalAlpha =
        (0.48 + 0.28 * Math.sin(z * 2) + 0.24 * o.l) * (focus === -1 || o.cl === focus ? 1 : 0.36);
      ctx.drawImage(stars[o.color][j], xx - sz / 2, yy - sz / 2, sz, sz);
    }
    for (let i = 0; i < 52; i++) {
      let p = dots[i * 173],
        u = (t * (0.04 + 0.065 * p.m) + p.u) % 1;
      let x = p.x * u - p.y * u * (1 - u) * 0.74,
        y = p.y * u + p.x * u * (1 - u) * 0.47;
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.85;
      ctx.drawImage(stars[i % 4 ? 2 : 5][5], x - 11, y - 11, 22, 22);
    }
    ctx.globalAlpha = 1;
  }
  function animate(now) {
    if (!document.hidden && playing && now - last > 32) {
      frame(now);
      last = now;
    }
    requestAnimationFrame(animate);
  }
  new ResizeObserver(resize).observe(world);
  resize();
  if (!reduce) requestAnimationFrame(animate);
  return {
    change(k) {
      focus = -1;
      mode = k;
      targets(k);
      paint();
      start = performance.now();
      if (reduce) frame(start);
    },
    highlight(k) {
      focus = k;
      frame(performance.now());
    },
    freeze(v) {
      playing = !v;
    },
  };
})();
