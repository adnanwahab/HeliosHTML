// A periodic height field, cloud cover and a sparse coastal settlement map.
// Shared by the GPU material and the software renderer.
export function randomStream(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

export function makeAtlas(width = 1280) {
  const height = width / 2, random = randomStream(268);
  const data = new Uint8Array(width * height * 4);
  const grid = Float32Array.from({length: 65536}, () => random());
  function noise(x, y, n) {
    x *= n; y *= n;
    const ix = Math.floor(x), iy = Math.floor(y), mask = Math.min(255, n - 1);
    const a = ix & mask, b = (ix+1) & mask, c = (iy & 255) << 8, d = ((iy+1) & 255) << 8;
    x -= ix; y -= iy;
    const u = x*x*(3-2*x), v = y*y*(3-2*y);
    return (grid[a+c]*(1-u) + grid[b+c]*u)*(1-v) + (grid[a+d]*(1-u) + grid[b+d]*u)*v;
  }
  function field(x, y, n, levels) {
    let amp = .52, f = 0;
    for (let i = 0; i < levels; i++, n *= 2) {
      f += (noise(x, y, n)-.5)*amp;
      x += .335; y += .353;
      amp *= .61;
    }
    return f;
  }
  const byte = x => Math.min(255, Math.max(0, 255*x));
  const heights = new Float32Array(width*height);
  for (let i = 0; i < heights.length; i++) {
    const x = (i%width)/width, y = (i/width|0)/width;
    const wx = x + .078*field(x, y, 8, 4), wy = y + .084*field(x+.6,y,8,4);
    const land = field(wx, wy+1.08, 8, 8) + .36*field(x,y-.7,4,4) + .02;
    heights[i] = land;
    const front = field(x, y*1.65, 8, 5);
    const clouds = field(x+.12*front, y*2.25+.14*field(x+.51,y,8,4)+.072*front, 16, 7);
    const settlement = noise(x, y, 64)*.54 + noise(x+.1, y, 128)*.46;
    const city = land>0 && land<.095 && settlement+random()*.36 > .86+land;
    data[4*i] = byte(.5+land*1.9);
    data[4*i+1] = byte((clouds + .25*front - .055)*3.8 + .58*Math.pow(Math.abs(4*y-1),9));
    data[4*i+2] = city ? 95+random()*160 : 0;
  }
  for (let i = width+1; i < heights.length; i++)
    data[i*4+3] = byte(.5+11*(heights[i]-heights[i-width-1]));
  return {data,width,height};
}

// A software sphere for browsers with no 3D context and for the initial frame.
export function renderDisc(atlas, hex, size, turn) {
  const {width, height, data} = atlas;
  const tint = hex.slice(1).match(/../g).map(v => parseInt(v,16));
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d'), out = ctx.createImageData(size,size);
  for(let i=0; i<size*size; i++) {
    const x = 2*((i%size)+.5)/size-1, y = 1-2*((i/size|0)+.5)/size;
    const zz = 1-x*x-y*y;
    if (zz < 0) continue;
    const z = Math.sqrt(zz);
    const u = (.5 + Math.atan2(z,-x)/(2*Math.PI) - turn + 1)%1;
    const p = 4*((u*width|0)+((Math.acos(y)/Math.PI*height|0)*width));
    const land = data[p]/255, cloud = data[p+1]/255, bump = data[p+3]/255;
    const sun = -.68*x+.68*y+.27*z;
    const light = .045 + .93*Math.max(0,sun)**.82;
    const rim = (1-z)**3 * Math.max(.18, .7+sun);
    const sea = .18+.26*land + .48*Math.pow(Math.min(1,2*land),5);
    const night = (data[p+2]/255)**2 * Math.max(0,Math.min(1,(.3-sun)*4));
    for (let k=0; k<3;k++) {
      const t = tint[k];
      const surface = land>.5 ? t*(.35+.5*bump)+land*41 : t*sea*[.42,.73,1.1][k];
      out.data[4*i+k] = (surface*(1-.72*cloud) + cloud*238)*light + rim*(t+80)
        + [410,252,104][k]*night + [2,4,10][k];
    }
    out.data[4*i+3] = Math.min(255,zz*size*90);
  }
  ctx.putImageData(out, 0, 0);
  return c;
}
