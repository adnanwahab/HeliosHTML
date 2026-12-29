// All sources are noise, with a different time scale for each part of the falls.
globalThis.WaterAmbience = class WaterAmbience {
  constructor() {
    this.flow = .65;
    this.paused = this.enabled = false;
  }
  async setEnabled(on) {
    clearTimeout(this.sleep);
    this.enabled = !!on;
    if (on) {
      if (!this.ctx || this.ctx.state === 'closed') {
        const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Context) throw new Error('Web Audio is unavailable in this browser.');
        this.ctx = new Context();
        this.build();
      }
      try { await this.ctx.resume(); }
      catch (err) { this.enabled = false; throw err; }
    } else if (this.ctx) {
      this.sleep = setTimeout(() => {
        if (!this.enabled && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
      }, 480);
    }
    this.mix();
    return this.enabled;
  }
  setFlow(value) {
    if (!Number.isFinite(value)) return;
    this.flow = Math.max(0, Math.min(1, value));
    this.mix();
  }
  setPaused(paused) { this.paused = !!paused; this.mix(); }
  mix() {
    if (!this.master) return;
    const f = this.flow, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.enabled && !this.paused ? .65 * Math.sqrt(f) : 0, t, .05);
    this.rumble.gain.setTargetAtTime(.15 + .7 * f, t, .22);
    this.wash.gain.setTargetAtTime(.22 + .18 * f, t, .14);
    this.spray.gain.setTargetAtTime(.035 + .075 * f, t, .17);
    this.ripples.gain.setTargetAtTime(.6 - .33 * f, t, .19);
  }
  build() {
    const c = this.ctx, rand = Math.random, rate = 24000;
    this.master = c.createGain();
    this.master.gain.value = 0;
    this.master.connect(c.destination);

    // Slowly varying, partially correlated stereo noise keeps the roar centered.
    const bed = c.createBuffer(2, 5 * rate, rate);
    const left = bed.getChannelData(0), right = bed.getChannelData(1);
    let level = .8, target = level;
    for (let i = 0; i < left.length; i++) {
      if (i % 3200 === 0) target = .57 + .45 * rand();
      level += (target - level) * .00065;
      const center = .4 * (2 * rand() - 1);
      left[i] = (center + 1.44 * rand() - .72) * level;
      right[i] = (center + 1.44 * rand() - .72) * level;
    }
    // Broad, short, upward-sweeping bands of turbulence in the splash zone.
    const stream = c.createBuffer(2, 13 * rate, rate);
    for (let i = 0; i < 550; i++) {
      const start = Math.floor(rand() * (stream.length - .1 * rate));
      const length = Math.floor((.012 + .078 * rand()) * rate);
      const hz = 430 + rand() ** 2 * 2800, pan = rand();
      const amp = .07 + .18 * rand(), decay = .13 + .25 * rand();
      let low = 0, band = 0;
      const l = stream.getChannelData(0), r = stream.getChannelData(1);
      for (let j = 0; j < length; j++) {
        const x = j / length, k = Math.min(.98, 6.28 * hz * (1 + .63 * x) / rate);
        low += k * band;
        band += k * (2 * rand() - 1 - low - decay * band);
        const m = 1 - x, splash = band * amp * Math.min(1, x * 12) * m * m * m;
        l[start+j] += splash * (1 - pan);
        r[start+j] += splash * pan;
      }
    }
    const layer = (buffer, speed, lo, hi) => {
      const source = c.createBufferSource(), gain = c.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.playbackRate.value = speed;
      gain.gain.value = 0;
      let node = source;
      for (const [kind, cutoff] of [['highpass', lo], ['lowpass', hi]]) {
        const filter = c.createBiquadFilter();
        filter.type = kind;
        filter.frequency.value = cutoff;
        filter.Q.value = 0;
        node.connect(filter);
        node = filter;
      }
      node.connect(gain);
      gain.connect(this.master);
      source.start(0, rand() * buffer.duration);
      return gain;
    };
    this.rumble = layer(bed, .782, 58, 370);
    this.wash = layer(bed, .941, 290, 1950);
    this.spray = layer(bed, 1.109, 1800, 7900);
    this.ripples = layer(stream, 1, 340, 4800);
  }
};
