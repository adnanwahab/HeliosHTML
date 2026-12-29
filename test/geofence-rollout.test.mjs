import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {launch, nActive, radius, expectedCrashes, pilotModel} from '../public/geofence-rollout/model.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const data = name => JSON.parse(read('geofence-rollout/' + name + '.json'));

test('Bill 14 embeds the map and retains Self Driving World and Movo', () => {
  const bill = JSON.parse(read('helios-published-bills.json')).slots.find(s => s.number === 14);
  assert.equal(bill.demo, '/public/self-driving-world.html');
  assert.equal(bill.geofenceDemo, '/public/geofence-rollout.html');
  const page = read('helios-published-laws.html');
  assert.ok(page.includes(bill.geofenceDemo));
  assert.ok(page.includes("frame.src=map.href+'?embed=1'"));
  assert.ok(page.includes('Try Movo'));
  assert.ok(read('self-driving-world.html').includes('./geofence-rollout.html'));
  assert.ok(read('geofence-rollout.html').includes('href="/?bill=14"'));
});

test('exactly 10,000 distinct locations start with the Houston parking lot', () => {
  const places = data('cities');
  assert.equal(places.length, 10000);
  assert.deepEqual(places[0], ['Houston', 'US', ...data('houston').center]);
  assert.equal(new Set(places.map(([name, code]) => name + '/' + code)).size, places.length);
  assert.equal(new Set(places.map(city => city.slice(2).join(','))).size, places.length);
  assert.ok(places.every(([, , x, y]) => Math.abs(x) <= 180 && Math.abs(y) <= 90));
  assert.ok(data('countries').length > 150);
});

test('each activation starts a separate geofence clock', () => {
  assert.deepEqual([0, 6, 7, 15, 26, 38, 51, 60].map(nActive), [1, 1, 2, 10, 100, 1000, 5000, 10000]);
  assert.equal(launch.length, 10000);
  assert.ok(launch.every((t, i) => nActive(t) === i + 1));
  assert.deepEqual([-1, 0, 2, 6, 12, 60].map(radius), [0, 25, 35, 185, 800, 800]);
  assert.equal(radius(60 - launch.at(-1)), 25);
});

test('pilot stays inside the growing fence for both detour and stop scenarios', () => {
  const lot = data('houston');
  const [lon,lat] = lot.center;
  const project = coords => Array.from({length:coords.length / 2}, (_,i) =>
    [(coords[2*i]-lon)*111195*Math.cos(lat*Math.PI/180), (lat-coords[2*i+1])*111195]);
  const {vehicle} = pilotModel(lot, project);
  for(const share of [true,false]) {
    for(let tick=0;tick<=1500;tick++){
      const t=tick/100;
      const [x,y] = vehicle(t,share);
      assert.ok(Math.hypot(x,y) <= radius(t));
    }
  }
  assert.deepEqual(vehicle(2,false).slice(0,2),vehicle(3,false).slice(0,2));
  assert.notDeepEqual(vehicle(2,true).slice(0,2),vehicle(2,false).slice(0,2));
});

test('assumed benefit applies only to shared alerts at equal mileage', () => {
  assert.equal(expectedCrashes(false,100),100);
  for (const factor of [1,2,5,10,20,50,100]) assert.equal(expectedCrashes(true,factor),100/factor);
});
