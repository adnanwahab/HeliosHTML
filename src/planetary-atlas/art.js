import { rng } from './planet.js';
const tau = Math.PI * 2;
export function thumbnail(canvas, i, color) {
  canvas.width = 420;
  canvas.height = 210;
  const c = canvas.getContext('2d'),
    rand = rng(524 + i);
  c.scale(3, 3);
  c.fillStyle = color;
  const glow = c.createRadialGradient(70, 42, 0, 70, 42, 66);
  glow.addColorStop(0, color + '36');
  glow.addColorStop(1, color + '00');
  c.fillStyle = glow;
  c.fillRect(0, 0, 140, 70);
  function line(points, stroke = color, alpha = 1, width = 1, fill = null) {
    c.globalAlpha = alpha;
    c.lineWidth = width;
    c.beginPath();
    for (let p of points) c.lineTo(...p);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    c.strokeStyle = stroke;
    c.stroke();
  }
  function dot(x, y, r = 1, alpha = 1, col = color) {
    c.globalAlpha = alpha;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fillStyle = col;
    c.fill();
  }
  if (i === 0) {
    for (let j = 0; j < 30; j++)
      for (let k = 0; k < 67; k++) {
        let x = k * 2.1,
          y =
            j * 1.33 +
            22 -
            20 * Math.exp(-(((x - 42 - j * 1.25) / 21) ** 2)) * Math.sin(j * 0.1 + 1) -
            8 * Math.sin(k * 0.12 + j * 0.24);
        dot(
          x,
          y,
          rand() * 0.8 + 0.17,
          Math.sin((x / 140) * Math.PI) * (0.3 + rand() * 0.68),
          rand() > 0.89 ? '#c0ffff' : color,
        );
      }
  } else if (i === 1) {
    for (let k = 0; k < 8; k++)
      for (let j = 0; j < 12; j++) {
        const x = j * 10 + (k % 2) * 5 + 11,
          y = 14 + k * 7,
          r = 5.1;
        const a = Array.from({ length: 7 }, (_, n) => [
          x + r * Math.sin((n * tau) / 6),
          y + r * 0.87 * Math.cos((n * tau) / 6),
        ]);
        const d = Math.hypot(x - 70, (y - 39) * 1.5);
        if (d < rand() * 17 + 45)
          line(
            a,
            color,
            (1 - d / 73) * (0.68 + rand() * 0.4),
            0.72,
            rand() > 0.68 ? '#c797ff' : rand() > 0.51 ? '#885aca' : '#592cb3',
          );
      }
  } else if (i === 2) {
    const all = Array.from({ length: 45 }, () => [18 + rand() * 105, 10 + rand() * 52]);
    for (let [x, y] of all) {
      for (let [u, v] of all)
        if (u > x && Math.hypot(x - u, y - v) < 25)
          line(
            [
              [x, y],
              [u, v],
            ],
            color,
            0.53,
            0.62,
          );
      dot(x, y, 3.5, 0.18);
      dot(x, y, 0.65 + rand() * 1.45, 0.9, rand() > 0.4 ? color : '#ffc9fc');
    }
  } else if (i === 3) {
    for (let j = 0; j < 14; j++) {
      const x = rand() * 67 + 5,
        u = x + rand() * (126 - x),
        r = rand() * 25 + 3;
      const path = Array.from({ length: 41 }, (_, n) => [
        x + ((u - x) * n) / 40,
        52 + Math.sin(j) * 5 - Math.sin((n * Math.PI) / 40) * (Math.abs(u - x) * 0.23 + r),
      ]);
      line(path, color, 0.3 + rand() * 0.63, 0.9);
      dot(...path[0], 1.6);
      dot(...path[40], 1.8);
      dot(...path[10 + j], 1.25, 1, '#ffdfad');
    }
  } else {
    for (let j = 0; j < 12; j++)
      for (let k = 0; k < 12; k++) {
        const x = 70 + (k - j) * 5,
          y = 31 + (k + j) * 1.85,
          d = Math.hypot(j - 6, k - 6),
          h = rand() * 42 * Math.exp(-d * 0.35) + 3;
        const a = [x, y - h],
          b = [x - 4.3, y - h - 1.6],
          p = [x + 4.3, y - h - 1.6];
        const o = 1 - d / 12;
        line([a, b, [x - 4.3, y - 1.6], [x, y], a], color, o, 0.36, '#146558');
        line([a, p, [x + 4.3, y - 1.6], [x, y], a], color, o, 0.36, '#083446');
        line([a, b, [x, y - h - 3.2], p, a], color, o, 0.35, color);
      }
  }
}
export function district(canvas, seed, year, col, build) {
  const c = canvas.getContext('2d'),
    random = rng(seed + 3142);
  canvas.width = 1000;
  canvas.height = 400;
  c.scale(2, 2);
  c.fillStyle = '#071521';
  c.fillRect(0, 0, 500, 200);
  function face(arr, fill, stroke) {
    c.beginPath();
    for (let a of arr) c.lineTo(...a);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 0.55;
      c.stroke();
    }
  }
  const boxes = [];
  for (let j = -17; j < 18; j++)
    for (let k = -17; k < 18; k++) {
      const x = 250 + (k - j) * 19,
        y = 120 + (k + j) * 9;
      const high = random() > 0.82,
        h = 8 + random() * (high ? 98 : 31),
        p = random(),
        park = p > 0.91;
      if (x < -40 || x > 540 || y < 0 || y > 335) continue;
      const dx = k % 4 === 0 ? 14 : 17;
      face(
        [
          [x - dx - 1, y],
          [x, y - 8],
          [x + dx + 1, y],
          [x, y + 8],
        ],
        park ? '#126359' : '#183049',
        '#359cb333',
      );
      if (park || j === -3 || k === 2 || p < 0.06) continue;
      const future = p < 0.28 && build;
      boxes.push([x, y, future ? (h * (year - 2026)) / 24 : h, dx - 4, future, p]);
    }
  boxes.sort((a, b) => a[1] - b[1]);
  for (let [x, y, h, w, f, p] of boxes) {
    let a = y - h,
      d = w * 0.48,
      line = f ? '#81ffbb88' : '#4ea6e855';
    face(
      [
        [x, a],
        [x + w, a - d],
        [x + w, y - d],
        [x, y],
      ],
      f ? '#155548' : '#0b2034',
      line,
    );
    face(
      [
        [x, a],
        [x - w, a - d],
        [x - w, y - d],
        [x, y],
      ],
      f ? '#21836e' : '#16405d',
      line,
    );
    face(
      [
        [x, a],
        [x - w, a - d],
        [x, a - 2 * d],
        [x + w, a - d],
      ],
      f ? '#7df7bf' : '#256182',
      line,
    );
    for (let i = 0; i < Math.floor(h / 5) - 1; i++)
      for (let k = 2; k < w - 1; k += 4) {
        c.fillStyle = random() > 0.6 ? col : '#3d637e';
        c.fillRect(x - k, a + i * 5 + 3 - k * 0.48, 2, 2);
      }
  }
  const g = c.createLinearGradient(0, 0, 0, 200);
  g.addColorStop(0, '#07111bab');
  g.addColorStop(0.4, '#07111b00');
  g.addColorStop(1, '#07111bc9');
  c.fillStyle = g;
  c.fillRect(0, 0, 500, 200);
  c.beginPath();
  c.arc(250, 88, 22, 0, tau);
  c.fillStyle = col + '55';
  c.fill();
  c.beginPath();
  c.arc(250, 88, 10, 0, tau);
  c.fillStyle = col;
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = 'white';
  c.stroke();
}
