// One vertical peak per arrival. Short tapered side strokes are a visual
// envelope, not extra arrivals. Both halves show the same relative pressure.
export function createChart(container, { seek, inspect }) {
  const d3 = window.d3;
  const mint = '#67f6d2', blue = '#54adff', white = '#f4f9ff';
  const x = d3.scaleLinear();
  const nearest = d3.bisector(p => p.time).center;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  let data = [], duration = 80, current = 0, drag = null, selected = null;
  let width, height, mid, bottom, radius, hoverTime = null;

  const wrap = d3.select(container).append('div')
    .attr('style', 'position:relative;width:100%;height:100%;overflow:hidden;font:12px Plex,monospace');
  const svg = wrap.append('svg').attr('width', '100%').attr('height', '100%')
    .attr('style', 'display:block;touch-action:none;cursor:ew-resize;user-select:none;outline-offset:-2px')
    .attr('role', 'slider').attr('tabindex', 0).attr('aria-valuemin', 0)
    .attr('aria-label', 'Impulse response, time in milliseconds');
  const grid = svg.append('g').attr('aria-hidden', true);
  const field = svg.append('g').attr('aria-hidden', true);
  const marker = svg.append('g').attr('visibility', 'hidden');
  const markLine = marker.append('line').attr('stroke-opacity', 0.65)
    .attr('stroke-dasharray', '2 3');
  const markDot = marker.append('circle').attr('r', 3).attr('stroke', '#0c1119');
  const head = svg.append('g').attr('fill', white).attr('aria-hidden', true);
  const stem = head.append('line').attr('y1', 5).attr('stroke', white).attr('stroke-width', 1.4);
  head.append('path').attr('d', 'M-4,1H4V5L0,9L-4,5Z');

  const tip = wrap.append('div').attr('role', 'tooltip')
    .attr('style', 'position:absolute;display:none;pointer-events:none;box-sizing:border-box;' +
      'background:#111c2bf5;border:1px solid #34465a;border-radius:6px;color:#eff6ff;' +
      'padding:7px 10px;line-height:17px;max-width:calc(100% - 10px);white-space:nowrap;' +
      'box-shadow:0 3px 12px #04070e66');
  const title = tip.append('div').attr('style', 'overflow:hidden;text-overflow:ellipsis');
  const info = tip.append('div').style('color', '#cfdbeb');
  const wallName = wall => wall[0].toUpperCase() + wall.slice(1) +
    (['floor', 'ceiling'].includes(wall) ? '' : ' wall');

  function show(ms, force = false) {
    hoverTime = ms;
    const p = ms == null || !data.length ? null : data[nearest(data, ms)];
    if (!force && selected === p) return;
    if (selected !== p) {
      selected = p;
      inspect(p);
    }
    marker.attr('visibility', p ? 'visible' : 'hidden');
    tip.style('display', p ? 'block' : 'none');
    if (!p) return;
    const px = x(p.time), color = p.order ? blue : mint;
    marker.attr('transform', `translate(${px},0)`);
    markLine.attr('y1', 2).attr('y2', bottom).attr('stroke', color);
    markDot.attr('cy', mid - radius * p.amplitude).attr('fill', color);
    title.style('color', color).text(p.order ? p.walls.map(wallName).join(' › ') : 'Direct sound');
    info.text(`${p.time.toFixed(2)} ms · ${(100 * p.amplitude).toFixed(1)}% strength`);
    const w = tip.node().offsetWidth;
    const h = tip.node().offsetHeight;
    const left = px + w + 16 <= width ? px + 12 : px - w - 12;
    tip.style('left', clamp(left, 5, width - w - 5) + 'px')
      .style('top', clamp(mid - h / 2, 2, height - h - 2) + 'px');
  }

  function draw() {
    width = wrap.node().clientWidth;
    height = wrap.node().clientHeight;
    if (!width || !height) return;
    bottom = height - 24;
    mid = Math.round((bottom + 4) / 2) + 0.5;
    radius = Math.max(1, mid - 5);
    x.domain([0, duration]).range([16.5, width - 15.5]);
    const ticks = x.ticks(Math.min(duration / 10, Math.max(2, Math.floor(width / 44))));
    grid.selectAll('line').data(ticks).join('line')
      .attr('x1', t => Math.round(x(t)) + 0.5).attr('x2', t => Math.round(x(t)) + 0.5)
      .attr('y1', 3).attr('y2', bottom).attr('stroke', '#243041').attr('stroke-opacity', 0.8);
    grid.selectAll('text').data(ticks).join('text')
      .attr('x', x).attr('y', height - 4).attr('text-anchor', 'middle')
      .attr('fill', '#8493a7').attr('font-size', 12).attr('font-family', 'Plex, monospace')
      .text(t => t === 0 ? '0 ms' : t);
    grid.selectAll('path').data([0]).join('path')
      .attr('d', `M${x(0)},${mid}H${x(duration)}`).attr('stroke', '#405167');

    // Keep a true amplitude scale across all material settings.
    const count = clamp(Math.round((x(1) - x(0)) * 0.33), 1, 6);
    function pulse(p) {
      const cx = x(p.time), h = radius * p.amplitude;
      if (!h) return '';
      let path = '';
      for (let i = -count; i <= count; i++) {
        const px = cx + i * 2.45;
        if (px < x(0) || px > x(duration)) continue;
        const y = h * Math.exp(-2.4 * (i / count) ** 2);
        path += `M${px},${mid - y}V${mid + y}`;
      }
      return path;
    }
    field.selectAll('path').data(data).join('path')
      .attr('d', pulse).attr('stroke', p => p.order ? blue : mint)
      .attr('stroke-width', 1.55).attr('stroke-linecap', 'round')
      .attr('stroke-opacity', p => p.order ? 0.87 : 1)
      .sort((a, b) => b.order - a.order);
    stem.attr('y2', bottom);
    tick(current);
    show(hoverTime, true);
  }

  function tick(ms) {
    current = clamp(ms, 0, duration);
    head.attr('transform', `translate(${x(current)},0)`);
    svg.attr('aria-valuenow', current.toFixed(1));
  }

  function point(event, scrub) {
    const ms = clamp(x.invert(d3.pointer(event, svg.node())[0]), 0, duration);
    if (scrub) {
      tick(ms);
      seek(ms);
    }
    show(ms);
  }

  svg.on('pointerdown', event => {
    if (event.button !== 0 || drag !== null) return;
    drag = event.pointerId;
    svg.node().setPointerCapture(drag);
    point(event, true);
  }).on('pointermove pointerenter', event => {
    if (drag === null || event.pointerId === drag) point(event, drag !== null);
  }).on('pointerup pointercancel lostpointercapture', event => {
    if (event.pointerId !== drag) return;
    drag = null;
    if (event.pointerType !== 'mouse' || event.type !== 'pointerup') show(null);
  }).on('pointerleave', () => {
    if (drag === null) show(null);
  }).on('focus', () => show(current)).on('blur', () => show(null))
    .on('keydown', event => {
      const step = event.shiftKey ? 10 : 1;
      const moves = {
        ArrowLeft: current - step, ArrowDown: current - step,
        ArrowRight: current + step, ArrowUp: current + step,
        Home: 0, End: duration
      };
      if (!Object.hasOwn(moves, event.key)) return;
      event.preventDefault();
      tick(moves[event.key]);
      seek(current);
      show(current);
    });

  const observer = new ResizeObserver(draw);
  observer.observe(container);
  return {
    update(paths, durationMs) {
      duration = durationMs;
      data = paths.filter(p => p.time <= duration).sort((a, b) => a.time - b.time);
      svg.attr('aria-valuemax', duration);
      draw();
    },
    tick,
    destroy() {
      observer.disconnect();
      if (selected) inspect(null);
      wrap.remove();
    }
  };
}
