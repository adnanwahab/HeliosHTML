import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { latLngToCell, cellToLatLng, cellToBoundary } from 'h3-js';
import { mesh, feature } from 'topojson-client';
import world from 'world-atlas/countries-50m.json' with { type: 'json' };
import simplified from 'world-atlas/countries-110m.json' with { type: 'json' };

// GeoNames settlements are packed in little-endian six-byte records.
// Generate H3 boundaries and country polygons once, outside the browser.
function hexagons(places) {
  if (places.length % 6) throw Error('Invalid planetary atlas settlement file');
  const cells = new Map();
  for (let i = 0; i < places.length; i += 6) {
    const lon = (places.readUInt16LE(i) * 360) / 65535 - 180;
    const lat = (places.readUInt16LE(i + 2) * 180) / 65535 - 90;
    const cell = latLngToCell(lat, lon, 2);
    const population = 2 ** (places.readUInt16LE(i + 4) / 2048) - 1;
    cells.set(cell, (cells.get(cell) ?? 0) + population);
  }
  return Array.from(cells, ([id, n]) => [
    ...cellToLatLng(id).reverse(),
    n,
    ...cellToBoundary(id).flatMap((point) => point.reverse()),
  ]);
}

export async function buildPlanetaryAtlas(root, out) {
  const dir = join(out, 'public', 'planetary-atlas');
  const save = (file, data) =>
    writeFile(
      join(dir, file),
      JSON.stringify(data, (_, value) => (typeof value === 'number' ? +value.toFixed(3) : value)),
    );
  await Promise.all([
    save('hex.json', hexagons(await readFile(join(dir, 'places.bin')))),
    save('borders.json', mesh(world, world.objects.countries)),
    save('regions.json', feature(simplified, simplified.objects.countries).features),
    build({
      entryPoints: [join(root, 'src', 'planetary-atlas', 'main.js')],
      outfile: join(dir, 'atlas.js'),
      bundle: true,
      platform: 'browser',
      format: 'esm',
      target: 'es2022',
      minify: true,
      legalComments: 'linked',
    }),
  ]);
}
