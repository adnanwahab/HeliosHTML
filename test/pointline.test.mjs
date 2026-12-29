import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const asset = name => new URL('../public/pointline/' + name, import.meta.url);
const ctx = createContext({});
for (const file of ['sample/data.js', 'shapes.js', 'scene.js', 'motion.js', 'kitti.js']) {
  runInContext(readFileSync(asset(file), 'utf8'), ctx, { filename: file });
}
const { kittiSample, parseKitti, splitCloud, cameraPixel, planMotion, market } = ctx;
const bytes = readFileSync(asset('sample/frame.xyzi'));
const raw = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const { boxes, points } = kittiSample(new Float32Array(raw.slice(0)));

test('KITTI 000008 keeps all returns, six labeled cars and their camera registration', () => {
  assert.equal(points.length, 122555 * 4);
  assert.deepEqual(Array.from(boxes, b => b.id), [1, 2, 3, 4, 5, 6]);
  const png = readFileSync(asset('sample/frame.png'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1242, 375]);
  for (const b of boxes) {
    assert.equal(b.type, 'Car');
    const [u, v] = cameraPixel([b.x, b.y, b.z]);
    assert.ok(u >= 0 && u < 1242 && v >= 0 && v < 375);
  }
  const split = splitCloud(points, boxes);
  assert.ok(split.bodies.every(b => b.pts.length > 0));
  assert.equal(split.bodies.reduce((n, b) => n + b.pts.length, split.points.length), points.length);
});

test('baseline moves without impact, forced 1–2 contact stops only that pair', () => {
  const base = planMotion(boxes, false, 1), forced = planMotion(boxes, true, 1);
  assert.equal(base.impact, null);
  assert.notEqual(base.at(7.9)[2].x, boxes[2].x);
  assert.deepEqual([...forced.pair], [1, 2]);
  const { t, speed } = forced.impact;
  assert.ok(Math.abs(t - .319575) < .00001 && Math.abs(speed - 3) < 1e-6);
  assert.ok(forced.at(t - .001)[0].vx > 0);
  assert.ok(forced.at(t).slice(0, 2).every(b => b.vx === 0 && b.vy === 0));
  assert.deepEqual(forced.at(7.9)[2], base.at(7.9)[2]);
});

test('swept SAT catches a rotated vehicle between 100 ms frames', () => {
  const car = { id: 1, type: 'Car', x: 0, y: 0, z: 1, l: 4, w: 2, h: 2, yaw: 0, vx: 200, vy: 0 };
  const target = { ...car, id: 2, x: 13, vx: 0, yaw: 90 };
  assert.equal(planMotion([car, target], false).impact.t, .05);
  assert.equal(planMotion([car, { ...target, z: 4 }], false).impact, null);
});

test('synthetic street has seven moving bodies and a selectable collision', () => {
  const scene = market();
  assert.equal(scene.bodies.length, 7);
  assert.deepEqual([...planMotion(scene.boxes, true, 1).pair], [1, 2]);
});

test('local KITTI import proposes static boxes and rejects truncated records', () => {
  const local = parseKitti(raw);
  assert.equal(local.points.length, points.length);
  assert.ok(local.boxes.length >= 2 && local.boxes.every(b => !b.vx && !b.vy));
  assert.throws(() => parseKitti(raw.slice(1)), /KITTI/);
});

test('catalog lists 50 distinct HTTPS dataset resources with access notes', () => {
  const rows = JSON.parse(readFileSync(asset('catalog.json'), 'utf8'));
  assert.equal(rows.length, 50);
  assert.equal(new Set(rows.map(r => r[1])).size, 50);
  assert.ok(rows.every(r => r.length === 5 && r.every(s => s.trim()) && new URL(r[1]).protocol === 'https:'));
});

test('Bill 14 embeds Pointline alongside its original self-driving demo', () => {
  const bills = JSON.parse(readFileSync(asset('../helios-published-bills.json'), 'utf8'));
  const bill = bills.slots.find(b => b.number === 14);
  assert.equal(bill.demo, '/public/self-driving-world.html');
  assert.equal(bill.pointlineDemo, '/public/pointline/index.html');
  const page = readFileSync(asset('../helios-published-laws.html'), 'utf8');
  assert.match(page, /\.pointlineDemo\b/);
  assert.match(page, /<iframe\b[^>]*pointline|createElement\(['"]iframe['"]\)[\s\S]{0,350}pointline/i);
});
