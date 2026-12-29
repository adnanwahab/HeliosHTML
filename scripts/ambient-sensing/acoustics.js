const faces = [['left', 'right'], ['floor', 'ceiling'], ['back', 'front']];
const axes = [0, 1, 2];

// Mirror an unfolded coordinate back into the original room.
function fold(x, length) {
  const phase = Math.abs(x) % (2 * length);
  return phase <= length ? phase : 2 * length - phase;
}

/**
 * Image-source paths for an omnidirectional impulse in a rectangular room.
 * Coordinates are [x, y (up), z] in metres. Absorption is the fraction of
 * energy lost at each surface. Times are in milliseconds from emission.
 */
export function traceRoom(source, receiver, size = [10, 4, 7], order = 3, absorption = 0.2) {
  const vector = v => Array.isArray(v) && v.length === 3 && axes.every(i => Number.isFinite(v[i]));
  if (!vector(size) || size.some(length => length <= 0)) {
    throw new RangeError('Room dimensions must be three positive numbers.');
  }
  for (const point of [source, receiver]) {
    if (!vector(point) || axes.some(i => point[i] < 0 || point[i] > size[i])) {
      throw new RangeError('Source and receiver must lie in the room.');
    }
  }
  if (!Number.isInteger(order) || order < 0 || order > 16) {
    throw new RangeError('Reflection order must be an integer from 0 to 16.');
  }
  if (!Number.isFinite(absorption) || absorption < 0 || absorption > 1) {
    throw new RangeError('Absorption must be between 0 and 1.');
  }

  const paths = [];
  const direct = Math.hypot(...axes.map(i => receiver[i] - source[i]));
  const reflection = Math.sqrt(1 - absorption);

  // Each mirrored receiver belongs to one tile. Its Manhattan index gives
  // exactly the number of wall crossings on the unfolded straight segment.
  function trace(tile) {
    const hits = [];
    const delta = axes.map(i => {
      const offset = tile[i] % 2 ? size[i] - receiver[i] : receiver[i];
      return tile[i] * size[i] + offset - source[i];
    });
    for (const i of axes) {
      const step = Math.sign(tile[i]);
      for (let n = 0; n < Math.abs(tile[i]); n++) {
        const plane = step > 0 ? n + 1 : -n;
        const t = (plane * size[i] - source[i]) / delta[i];
        // Contacts at an endpoint duplicate an image of lower order.
        if (!(t > 1e-12 && t < 1 - 1e-12)) return;
        hits.push({ t, axis: i, side: Math.abs(plane % 2) });
      }
    }
    hits.sort((a, b) => a.t - b.t);
    const points = [source.slice()];
    const walls = [];
    for (let j = 0; j < hits.length; j++) {
      const { t, axis, side } = hits[j];
      // An exact edge or corner has no unique surface normal.
      if (j && t - hits[j - 1].t < 1e-12) return;
      const point = axes.map(i => fold(source[i] + delta[i] * t, size[i]));
      point[axis] = side * size[axis];
      points.push(point);
      walls.push(faces[axis][side]);
    }
    points.push(receiver.slice());
    const distance = Math.hypot(...delta);
    // At a coincident source and receiver the point-source gain is singular.
    // Use a 1 m reference there, with no gain above the direct impulse.
    const gain = distance ? Math.min(1, (direct || 1) / distance) : 1;
    paths.push({
      points, walls, distance, time: distance * 1000 / 343,
      order: hits.length, amplitude: gain * reflection ** hits.length
    });
  }

  for (let x = -order; x <= order; x++) {
    const yLimit = order - Math.abs(x);
    for (let y = -yLimit; y <= yLimit; y++) {
      const zLimit = yLimit - Math.abs(y);
      for (let z = -zLimit; z <= zLimit; z++) trace([x, y, z]);
    }
  }
  return paths.sort((a, b) => a.distance - b.distance);
}
