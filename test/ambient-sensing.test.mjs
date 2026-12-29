import test from 'node:test';
import assert from 'node:assert/strict';
import { traceRoom } from '../scripts/ambient-sensing/acoustics.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const source = [1.11, 1.23, 3.06];
const receiver = [7.38, 2.13, 4.44];
const room = [10, 4, 7];

test('direct arrival and a right-wall echo at normal incidence', () => {
  const s = [2, 1, 3], r = [8, 1, 3];
  const paths = traceRoom(s, r, room, 1, 0.36);
  assert.equal(paths.length, 7);
  assert.equal(paths[0].distance, 6);
  assert.equal(paths[0].amplitude, 1);
  close(paths[0].time, 6000 / 343);
  const echo = paths.find(p => p.walls[0] === 'right');
  assert.deepEqual(echo.points, [s, [10, 1, 3], r]);
  close(echo.time, 10000 / 343);
  close(echo.amplitude, 0.48);
  assert.equal(traceRoom(s, r, room, 0).length, 1);
});

test('path counts, length, time, absorption and equal incidence/reflection angles', () => {
  const paths = traceRoom(source, receiver);
  assert.deepEqual([0, 1, 2, 3].map(n => paths.filter(p => p.order === n).length), [1, 6, 18, 38]);
  const walls = ['left', 'right', 'floor', 'ceiling', 'back', 'front'];
  let last = 0;
  for (const p of paths) {
    assert.ok(p.time >= last);
    last = p.time;
    assert.equal(p.points.length, p.order + 2);
    assert.equal(p.walls.length, p.order);
    let length = 0, previous;
    for (let i = 1; i < p.points.length; i++) {
      const a = p.points[i - 1], b = p.points[i];
      assert.ok(b.every((x, k) => x >= 0 && x <= room[k]));
      const segment = b.map((x, k) => x - a[k]);
      const d = Math.hypot(...segment);
      length += d;
      const direction = segment.map(x => x / d);
      if (previous) {
        const face = walls.indexOf(p.walls[i - 2]);
        assert.ok(face >= 0);
        const axis = Math.floor(face / 2);
        close(a[axis], (face % 2) * room[axis]);
        previous[axis] *= -1;
        direction.forEach((x, k) => close(x, previous[k]));
      }
      previous = direction;
    }
    close(p.distance, length);
    close(p.time, length * 1000 / 343);
    close(p.amplitude, (paths[0].distance / length) * 0.8 ** (p.order / 2));
  }
});

test('reciprocity and complete absorption', () => {
  const a = traceRoom(source, receiver, room, 4, 1);
  const b = traceRoom(receiver, source, room, 4, 0);
  assert.equal(a.length, b.length);
  a.forEach((path, i) => {
    close(path.distance, b[i].distance);
    assert.equal(path.amplitude, i ? 0 : 1);
    assert.ok(b[i].amplitude > 0);
  });
});

test('coincident, surface and corner cases are finite without duplicate bounces', () => {
  const center = [5, 2, 3.5];
  const paths = traceRoom(center, center);
  assert.equal(paths[0].time, 0);
  assert.equal(paths[0].amplitude, 1);
  for (const p of [...paths, ...traceRoom([0, 0, 0], [10, 4, 7])]) {
    assert.ok(Number.isFinite(p.amplitude) && Number.isFinite(p.time));
    if (p.order) p.points.slice(1).forEach((point, i) => assert.notDeepEqual(point, p.points[i]));
  }
  assert.ok(!traceRoom([0, 1, 3], receiver, room, 1).some(p => p.walls[0] === 'left'));
});

test('rejects invalid inputs', () => {
  for (const point of [null, [1, 2], [0, 0, NaN], [11, 2, 2], [-1, 1, 1]]) {
    assert.throws(() => traceRoom(point, receiver), RangeError);
  }
  for (const args of [[[1, 0, 1]], [room, -1], [room, 1.5], [room, Infinity], [room, 2, 1.1]]) {
    assert.throws(() => traceRoom(source, receiver, ...args), RangeError);
  }
});

test('Bill 38 keeps Replay Analyzer and offers a self-contained sound lab', async () => {
  const { readFile } = await import('node:fs/promises');
  const read = path => readFile(new URL('../public/' + path, import.meta.url), 'utf8');
  const catalog = JSON.parse(await read('helios-published-bills.json'));
  const bill = catalog.slots.find(slot => slot.number === 38);
  assert.equal(bill.demo, '/public/replay-analyzer.html');
  assert.equal(bill.ambientSensingDemo, '/public/ambient-sensing.html');
  const gallery = await read('helios-published-laws.html');
  assert.ok(gallery.includes(bill.ambientSensingDemo));
  assert.ok(gallery.includes("frame.src=sensing.href+'?embed=1'"));
  const page = await read('ambient-sensing.html');
  for (const file of ['lab.js', 'd3.min.js', 'lab.css']) {
    assert.ok(page.includes('./ambient-sensing/' + file));
    assert.ok((await read('ambient-sensing/' + file)).length > 0);
  }
  assert.doesNotMatch(await read('ambient-sensing/lab.js'), /getUserMedia/);
});
