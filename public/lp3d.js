// lp3d.js: window.LP3D, the small 3D helper the December 1 landing pages call to draw the
// figure beside each headline. The pages were designed in Claude Design against a bundled
// helper (three.js WebGPU plus these functions) that is only served inside claude.ai, so this
// rebuilds the same API on three.js r187 from jsdelivr, the build source-within.html also
// uses. WebGPURenderer falls back to WebGL 2 where WebGPU is missing, and the scenes that
// shade with TSL node materials work on both.
//
// LP3D.mount(el, build, opts) returns a handle at once and draws once three.js has loaded:
// it renders into the <canvas> inside `el` and moves the [data-lab="name"] labels in `el`.
//   handle.set({accent, motion})  rebuild with a new accent, or start/stop the motion
//   handle.poke(values)           merge values into api.opts for the scene to read
//   handle.destroy()
// opts: pal, accent, motion, seed, shadows (shadow maps on), on(name, value) for api.emit.
// build(api) returns {scene, camera, still, fit(w, h), update(t, dt)}. fit runs after every
// resize, once a perspective camera's aspect is set; update runs every frame (dt in seconds,
// 0 on the first frame, which snaps eased values), or once at t = still with dt = 0 when
// motion is off or the reader prefers reduced motion. Drawing pauses while `el` is off screen.
(() => {
  'use strict';
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.webgpu.js';
  let loading = null;
  const loadThree = () => (loading ||= import(THREE_URL));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // mulberry32: a small seeded random number generator, so every visit grows the same scene.
  function seeded(seed) {
    let a = (seed >>> 0) || 1;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));

  function glowTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.22, 'rgba(255,255,255,0.6)');
    r.addColorStop(0.55, 'rgba(255,255,255,0.16)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // One geometry from many, keeping the attributes they all share.
  function merge(THREE, geometries) {
    const list = geometries.map(g => (g.index ? g.toNonIndexed() : g));
    const first = list[0].attributes;
    const names = Object.keys(first).filter(n => list.every(g => g.attributes[n]?.itemSize === first[n].itemSize));
    const out = new THREE.BufferGeometry();
    for (const n of names) {
      const {itemSize, normalized} = first[n];
      const array = new first[n].array.constructor(list.reduce((sum, g) => sum + g.attributes[n].count * itemSize, 0));
      let o = 0;
      for (const g of list) {
        const a = g.attributes[n];
        for (let i = 0; i < a.count; i++) for (let k = 0; k < itemSize; k++) array[o++] = a.getComponent(i, k);
      }
      out.setAttribute(n, new THREE.BufferAttribute(array, itemSize, normalized));
    }
    return out;
  }

  function makeApi(THREE, opts, view) {
    const v = new THREE.Vector3();
    let glowMap = null;
    return {
      THREE, TSL: THREE.TSL, opts,
      rand: seeded(opts.seed ?? 1),
      seeded,
      clamp,
      lerp: (a, b, t) => a + (b - a) * t,
      smooth: (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); },
      ease: x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
      damp: (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt)),
      width: () => view.w,
      height: () => view.h,
      emit: (name, value) => opts.on?.(name, value),
      std: (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.7, ...o}),
      basic: (color, o = {}) => new THREE.MeshBasicMaterial({color, ...o}),
      tube: (path, radius, material, segments = 64, radial = 8) =>
        new THREE.Mesh(new THREE.TubeGeometry(path, segments, radius, radial, false), material),
      merge: geometries => merge(THREE, geometries),
      // A soft additive halo, `size` world units across.
      glow(color, size = 1, opacity = 1) {
        glowMap ||= glowTexture(THREE);
        const s = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowMap, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
        }));
        s.scale.setScalar(size);
        return s;
      },
      // Sky/ground hemisphere light plus one directional sun, which can cast shadows.
      lights(scene, o = {}) {
        const hemi = new THREE.HemisphereLight(o.sky ?? '#ffffff', o.ground ?? '#808080', o.hemi ?? 1.5);
        const sun = new THREE.DirectionalLight(o.sun ?? '#ffffff', o.dir ?? 2);
        sun.position.set(...(o.pos || [4, 8, 6]));
        if (o.shadow) {
          const s = o.shadowSize ?? 8, cam = sun.shadow.camera;
          sun.castShadow = true;
          Object.assign(cam, {left: -s, right: s, top: s, bottom: -s, near: 0.5, far: 80});
          sun.shadow.mapSize.set(2048, 2048);
          sun.shadow.bias = -0.0004;
          sun.shadow.normalBias = 0.02;
        }
        scene.add(hemi, sun, sun.target);
        return {hemi, sun};
      },
      // Back the camera away from `target` along `dir` until a w × h × d box fits the view.
      frameBox(camera, target, dir, w, h, d = 0) {
        const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
        const dist = Math.max(h / 2 / tanV, w / 2 / (tanV * camera.aspect)) + d / 2;
        camera.position.copy(target).addScaledVector(v.copy(dir).normalize(), dist);
        camera.lookAt(target);
        return dist;
      },
      // Pin the [data-lab="name"] label to fn()'s point; fn may return null to hide it.
      // The returned anchor's side ('top', 'bottom', 'left' or 'right') can change later.
      lab(name, fn, side = 'top') {
        const anchor = {name, fn, side, el: view.root.querySelector(`[data-lab="${CSS.escape(name)}"]`)};
        view.anchors.push(anchor);
        return anchor;
      },
    };
  }

  function mount(root, build, initial = {}) {
    const opts = {...initial};
    const view = {root, anchors: [], w: 0, h: 0};
    const canvas = root.querySelector('canvas') || root.appendChild(document.createElement('canvas'));
    let THREE = null, renderer = null, s = null, v = null, ro = null, io = null;
    let raf = 0, dead = false, onScreen = true, t = 0, last = 0;
    const moving = () => opts.motion !== false && !reducedMotion.matches;

    function size(force) {
      const w = Math.max(1, Math.round(canvas.clientWidth || root.clientWidth));
      const h = Math.max(1, Math.round(canvas.clientHeight || root.clientHeight));
      if (!force && w === view.w && h === view.h) return false;
      view.w = w;
      view.h = h;
      renderer.setSize(w, h, false);
      if (s.camera.isPerspectiveCamera) s.camera.aspect = w / h;
      s.fit?.(w, h);
      s.camera.updateProjectionMatrix();
      return true;
    }

    function place() {
      for (const a of view.anchors) {
        const el = a.el;
        if (!el) continue;
        const p = a.fn();
        if (p) v.copy(p).project(s.camera);
        if (!p || v.z < -1 || v.z > 1) { el.style.opacity = '0'; continue; }
        const x = ((v.x + 1) / 2) * view.w, y = ((1 - v.y) / 2) * view.h;
        const ew = el.offsetWidth, eh = el.offsetHeight, gap = 10;
        let lx = x - ew / 2, ly = y - eh - gap;
        if (a.side === 'bottom') ly = y + gap;
        else if (a.side === 'left') { lx = x - ew - gap; ly = y - eh / 2; }
        else if (a.side === 'right') { lx = x + gap; ly = y - eh / 2; }
        lx = clamp(lx, 4, Math.max(4, view.w - ew - 4));
        ly = clamp(ly, 4, Math.max(4, view.h - eh - 4));
        el.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px)`;
        el.style.opacity = '1';
      }
    }

    function draw(time, dt) {
      s.update?.(time, dt);
      renderer.render(s.scene, s.camera);
      place();
    }

    function frame(now) {
      raf = 0;
      if (dead) return;
      // The very first frame gets dt = 0; a frame after a pause steps as if 1/60 s passed.
      const dt = last ? Math.min(0.1, (now - last) / 1000) : t ? 1 / 60 : 0;
      last = now;
      t += dt;
      draw(t, dt);
      if (moving() && onScreen) raf = requestAnimationFrame(frame);
    }

    function play() {
      if (dead || !s) return;
      if (!moving()) {
        cancelAnimationFrame(raf);
        raf = 0;
        draw(s.still ?? 0, 0);
      } else if (!onScreen) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    }

    function dispose(scene) {
      scene?.traverse(o => {
        o.geometry?.dispose();
        for (const m of [].concat(o.material || [])) m.dispose();
      });
    }

    function make() {
      view.anchors.length = 0;
      s = build(makeApi(THREE, opts, view));
      size(true);
    }

    loadThree().then(async mod => {
      if (dead) return;
      THREE = mod;
      v = new THREE.Vector3();
      renderer = new THREE.WebGPURenderer({canvas, antialias: true, alpha: true});
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.shadowMap.enabled = !!opts.shadows;
      await renderer.init();
      if (dead) { renderer.dispose(); return; }
      make();
      ro = new ResizeObserver(() => { if (s && size() && !moving()) draw(s.still ?? 0, 0); });
      ro.observe(root);
      io = new IntersectionObserver(entries => { onScreen = entries.some(e => e.isIntersecting); play(); });
      io.observe(root);
      reducedMotion.addEventListener('change', play);
      play();
    }).catch(err => console.warn('LP3D could not start the 3D figure:', err));

    return {
      set(o = {}) {
        const rebuild = ('accent' in o && o.accent !== opts.accent) || ('pal' in o && o.pal !== opts.pal);
        Object.assign(opts, o);
        if (!s || dead) return;
        if (rebuild) { dispose(s.scene); make(); }
        play();
      },
      poke(o = {}) { Object.assign(opts, o); },
      destroy() {
        dead = true;
        cancelAnimationFrame(raf);
        ro?.disconnect();
        io?.disconnect();
        reducedMotion.removeEventListener('change', play);
        if (s) dispose(s.scene);
        renderer?.dispose();
      },
    };
  }

  window.LP3D = {mount};
})();
