const WIDTH = 960;
const HEIGHT = 540;
const STORAGE_KEY = 'helios-capture-the-flag-doodle-v1';

export function initDoodle({onCapture = () => {}} = {}) {
  const canvas = document.getElementById('doodle-canvas');
  const color = document.getElementById('doodle-color');
  const size = document.getElementById('doodle-size');
  const undo = document.getElementById('doodle-undo');
  const clear = document.getElementById('doodle-clear');
  const download = document.getElementById('doodle-download');
  const status = document.getElementById('doodle-status');
  if (![canvas, color, size, undo, clear, download, status].every(Boolean)) return () => {};
  const context = canvas.getContext('2d');
  if (!context) {
    status.textContent = 'Drawing is unavailable in this browser.';
    for (const control of [color, size, undo, clear, download]) control.disabled = true;
    return () => {};
  }

  let strokes = [];
  const history = [];
  let active = null;
  let pointerId = null;
  let renderFrame = 0;
  let destroyed = false;
  let storageAvailable = true;
  canvas.style.width = '100%';
  canvas.style.height = 'auto';
  canvas.style.aspectRatio = `${WIDTH} / ${HEIGHT}`;
  canvas.style.touchAction = 'none';
  canvas.style.display = 'block';
  if (!canvas.hasAttribute('aria-label')) canvas.setAttribute('aria-label', 'Doodle canvas. Draw with a mouse, pen or touch.');

  function validStrokes(value) {
    if (!Array.isArray(value) || value.length > 2000) return false;
    let points = 0;
    return value.every(stroke => {
      if (!stroke || !/^#[0-9a-f]{6}$/i.test(stroke.color) || !Number.isFinite(stroke.width) || stroke.width < 2 || stroke.width > 24 || !Array.isArray(stroke.points) || !stroke.points.length) return false;
      points += stroke.points.length;
      return points <= 100000 && stroke.points.every(point => point && Number.isFinite(point.x) && Number.isFinite(point.y) && point.x >= 0 && point.x <= WIDTH && point.y >= 0 && point.y <= HEIGHT);
    });
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      if (saved.length > 6000000) throw new Error('Saved drawing is too large');
      const data = JSON.parse(saved);
      if (data?.version !== 1 || !validStrokes(data.strokes)) throw new Error('Invalid drawing');
      strokes = data.strokes;
    }
  } catch {
    storageAvailable = false;
  }

  function paintStroke(target, stroke) {
    target.strokeStyle = stroke.color;
    target.fillStyle = stroke.color;
    target.lineWidth = stroke.width;
    target.lineCap = 'round';
    target.lineJoin = 'round';
    target.beginPath();
    if (stroke.points.length === 1) {
      const point = stroke.points[0];
      target.arc(point.x, point.y, stroke.width / 2, 0, Math.PI * 2);
      target.fill();
    } else {
      stroke.points.forEach((point, index) => index ? target.lineTo(point.x, point.y) : target.moveTo(point.x, point.y));
      target.stroke();
    }
  }

  function paint(target, width, height) {
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.fillStyle = '#ffffff';
    target.fillRect(0, 0, width, height);
    target.setTransform(width / WIDTH, 0, 0, height / HEIGHT, 0, 0);
    for (const stroke of strokes) paintStroke(target, stroke);
  }

  function render() {
    renderFrame = 0;
    paint(context, canvas.width, canvas.height);
    undo.disabled = !strokes.length && !history.length;
    clear.disabled = !strokes.length;
    download.disabled = !strokes.length;
  }

  function scheduleRender() {
    if (!renderFrame && !destroyed) renderFrame = requestAnimationFrame(render);
  }

  function resize() {
    const cssWidth = canvas.getBoundingClientRect().width || WIDTH;
    const pixelWidth = Math.max(WIDTH, Math.round(cssWidth * Math.min(window.devicePixelRatio || 1, 3)));
    const pixelHeight = Math.round(pixelWidth * HEIGHT / WIDTH);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    render();
  }

  function persist(message = 'Doodle saved in this browser.') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({version: 1, strokes}));
      storageAvailable = true;
    } catch {
      storageAvailable = false;
    }
    status.textContent = storageAvailable ? message : 'Drawing kept for this visit. Download a PNG to keep it.';
  }

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    const style = getComputedStyle(canvas);
    const left = parseFloat(style.borderLeftWidth) || 0;
    const right = parseFloat(style.borderRightWidth) || 0;
    const top = parseFloat(style.borderTopWidth) || 0;
    const bottom = parseFloat(style.borderBottomWidth) || 0;
    return {
      x: Math.max(0, Math.min(WIDTH, (event.clientX - rect.left - left) * WIDTH / (rect.width - left - right || 1))),
      y: Math.max(0, Math.min(HEIGHT, (event.clientY - rect.top - top) * HEIGHT / (rect.height - top - bottom || 1))),
    };
  }

  function start(event) {
    if (active || event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    pointerId = event.pointerId;
    active = {color: /^#[0-9a-f]{6}$/i.test(color.value) ? color.value : '#172c23', width: Math.max(2, Math.min(24, Number(size.value) || 5)), points: [point(event)]};
    strokes.push(active);
    try { canvas.setPointerCapture(pointerId); } catch {}
    scheduleRender();
  }

  function move(event) {
    if (!active || event.pointerId !== pointerId) return;
    event.preventDefault();
    const samples = event.getCoalescedEvents?.();
    for (const sample of samples?.length ? samples : [event]) {
      const next = point(sample);
      const last = active.points[active.points.length - 1];
      if (Math.hypot(next.x - last.x, next.y - last.y) >= 0.3) active.points.push(next);
    }
    scheduleRender();
  }

  function finish(event) {
    if (!active || (event && event.pointerId !== pointerId)) return;
    const finishedPointer = pointerId;
    active = null;
    pointerId = null;
    history.push({type: 'stroke'});
    if (history.length > 60) history.shift();
    try { if (canvas.hasPointerCapture(finishedPointer)) canvas.releasePointerCapture(finishedPointer); } catch {}
    render();
    persist();
    onCapture();
  }

  function undoStroke() {
    finish();
    const action = history.pop();
    if (action?.type === 'clear') strokes = action.strokes;
    else strokes.pop();
    render();
    persist(strokes.length ? 'Last change undone. Doodle saved in this browser.' : 'Canvas is blank.');
  }

  function clearCanvas() {
    finish();
    if (!strokes.length) return;
    history.push({type: 'clear', strokes});
    if (history.length > 60) history.shift();
    strokes = [];
    render();
    persist('Canvas cleared. Undo can bring it back.');
  }

  function downloadPNG() {
    finish();
    if (!strokes.length) return;
    const exported = document.createElement('canvas');
    exported.width = WIDTH * 2;
    exported.height = HEIGHT * 2;
    const output = exported.getContext('2d');
    if (!output) { status.textContent = 'PNG export is unavailable in this browser.'; return; }
    paint(output, exported.width, exported.height);
    exported.toBlob(blob => {
      if (!blob) { status.textContent = 'The PNG could not be created. Your drawing is still here.'; return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `capture-the-flag-doodle-${new Date().toISOString().slice(0, 10)}.png`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'PNG download started. Your doodle has a white background.';
    }, 'image/png');
  }

  canvas.addEventListener('pointerdown', start);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
  canvas.addEventListener('lostpointercapture', finish);
  undo.addEventListener('click', undoStroke);
  clear.addEventListener('click', clearCanvas);
  download.addEventListener('click', downloadPNG);
  window.addEventListener('resize', resize);
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  observer?.observe(canvas);
  resize();
  status.textContent = !storageAvailable ? 'Drawing kept for this visit. Download a PNG to keep it.' : strokes.length ? 'Your saved doodle is ready.' : 'Draw with a mouse, pen or touch. Your doodle stays in this browser.';
  if (strokes.length) onCapture();

  return () => {
    finish();
    destroyed = true;
    if (renderFrame) cancelAnimationFrame(renderFrame);
    observer?.disconnect();
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointerdown', start);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', finish);
    canvas.removeEventListener('pointercancel', finish);
    canvas.removeEventListener('lostpointercapture', finish);
    undo.removeEventListener('click', undoStroke);
    clear.removeEventListener('click', clearCanvas);
    download.removeEventListener('click', downloadPNG);
  };
}
