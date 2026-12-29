// Constant-velocity preview, in metres and seconds. Each cuboid keeps its yaw
// and elevation. Only the first contact pair stops. There is no force model.
function planMotion(boxes, collision, chosenId) {
  const end = 7.9, eps = 1e-8;
  const tracks = boxes.map(b => ({
    ...b, vx: Number.isFinite(b.vx) ? b.vx : 0,
    vy: Number.isFinite(b.vy) ? b.vy : 0
  }));
  const bodies = tracks.map(b => {
    const yaw = b.yaw * Math.PI / 180;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return {b, u: [c, s], v: [-s, c], r: Math.hypot(b.l, b.w) / 2};
  });

  function radius(body, x, y) {
    return (body.b.l * Math.abs(x * body.u[0] + y * body.u[1]) +
            body.b.w * Math.abs(x * body.v[0] + y * body.v[1])) / 2;
  }

  // Sweep both footprints against the four face normals. Each projection
  // supplies an interval of times when the two projected ranges overlap.
  function contact(A, B, vx, vy, limit) {
    const a = A.b, b = B.b;
    if (Math.abs(a.z - b.z) >= (a.h + b.h) / 2) return null;
    const dx = b.x - a.x, dy = b.y - a.y;
    if (Math.abs(dx) > A.r + B.r + Math.abs(vx) * limit + eps ||
        Math.abs(dy) > A.r + B.r + Math.abs(vy) * limit + eps) return null;
    let first = -Infinity, last = Infinity;
    for (const [x,y] of [A.u, A.v, B.u, B.v]) {
      const d = dx * x + dy * y, speed = vx * x + vy * y;
      const span = radius(A,x,y) + radius(B,x,y);
      if (Math.abs(speed) < eps) {
        if (Math.abs(d) > span + eps) return null;
        continue;
      }
      const t1 = (d - span) / speed, t2 = (d + span) / speed;
      first = Math.max(first, Math.min(t1,t2));
      last = Math.min(last, Math.max(t1,t2));
      if (first > last + eps || first > limit + eps || last < -eps) return null;
    }
    if (last <= eps && first < 0) return null; // Already moving apart.
    return Math.max(0, Math.min(first, limit));
  }

  // Report the contact point halfway along the touching edge, or the corner
  // itself for corner-to-face impacts. Includes centres in world coordinates.
  function impactFor(A, B, t) {
    const a = A.b, b = B.b;
    const at = (o) => [o.x + t * o.vx, o.y + t * o.vy];
    const [ax, ay] = at(a), [bx, by] = at(b);
    const points = [];
    function corners(P, Q, px, py, qx, qy) {
      for (const du of [-P.b.l / 2, P.b.l / 2]) {
        for (const dv of [-P.b.w / 2, P.b.w / 2]) {
          const x = px + P.u[0] * du + P.v[0] * dv;
          const y = py + P.u[1] * du + P.v[1] * dv;
          const dx = x - qx, dy = y - qy;
          if (Math.abs(Q.u[0]*dx + Q.u[1]*dy) <= Q.b.l / 2 + eps &&
              Math.abs(Q.v[0]*dx + Q.v[1]*dy) <= Q.b.w / 2 + eps) points.push([x,y]);
        }
      }
    }
    corners(A,B,ax,ay,bx,by);
    corners(B,A,bx,by,ax,ay);
    if (!points.length) points.push([(ax + bx) / 2, (ay + by) / 2]);
    const mean = k => points.reduce((sum,p) => sum + p[k], 0) / points.length;
    return { t, a:a.id, b:b.id, x:mean(0), y:mean(1), speed:Math.hypot(a.vx - b.vx, a.vy - b.vy) };
  }

  let impact = null;
  if (collision) {
    // Aim the selected vehicle at a compatible lead vehicle. If no vehicle
    // leads it, choose the closest reachable vehicle. The target keeps its
    // recorded motion. Other participants never join this hypothetical pair.
    const cars = bodies.filter(o => ['Car','Truck','Bus'].includes(o.b.type));
    const A = cars.find(o => o.b.id === chosenId) || cars[0];
    if (!A) return null;
    let best = null;
    for (const B of cars) {
      if (A === B) continue;
      const dx = B.b.x - A.b.x, dy = B.b.y - A.b.y;
      const d = Math.hypot(dx, dy);
      if (d <= eps) continue;
      // With unit closing speed, the sweep time is the exact distance
      // to first contact. Skip tracks already overlapping the chosen box.
      const gap = contact(A, B, dx/d, dy/d, d);
      if (gap === null || gap <= eps) continue;
      const forward = dx * A.u[0] + dy * A.u[1];
      const lateral = Math.abs(dx * A.v[0] + dy * A.v[1]);
      const ahead = forward > 0 && lateral < (A.b.w + B.b.w) / 2;
      if (!best || (ahead && !best.ahead) || (ahead === best.ahead && d < best.d)) {
        best = {B, d, ahead, gap, dx, dy};
      }
    }
    if (!best) return null;
    const {B, gap, d, dx, dy} = best;
    // 3 m/s closing speed for nearby pairs. For larger gaps increase the
    // hypothetical closing speed to keep the contact inside the preview.
    const speed = Math.max(3, gap / 4);
    A.b.vx = B.b.vx + speed * dx / d;
    A.b.vy = B.b.vy + speed * dy / d;
    const t = contact(A, B, A.b.vx - B.b.vx, A.b.vy - B.b.vy, end);
    if (t === null) return null;
    impact = impactFor(A, B, t);
  } else {
    for (let i = 0; i < bodies.length; i++) {
      const A = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const B = bodies[j], vx = A.b.vx - B.b.vx, vy = A.b.vy - B.b.vy;
        if (Math.abs(vx) < eps && Math.abs(vy) < eps) continue;
        const t = contact(A,B,vx,vy,impact ? impact.t : end);
        if (t !== null && (!impact || t < impact.t)) impact = impactFor(A,B,t);
      }
    }
  }
  const pair = impact ? [impact.a, impact.b] : [];
  function at(t) {
    const now = Math.max(0, Math.min(t, end));
    return tracks.map(b => {
      const stopped = impact && now >= impact.t && pair.includes(b.id);
      const dt = stopped ? impact.t : now;
      return { ...b, x:b.x + b.vx * dt, y:b.y + b.vy * dt,
               vx:stopped ? 0 : b.vx, vy:stopped ? 0 : b.vy };
    });
  }
  return {at, impact, pair};
}
