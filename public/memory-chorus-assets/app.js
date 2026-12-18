const $ = (id) => document.getElementById(id),
  svg = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>',
  num = (n) => n.toLocaleString('en-US');
const modes = [
  [
    'Open forum',
    'forum',
    'One public thread · Most supported comments first',
    'Everyone backs one comment. Popular readings get the first word.',
    'Show all viewpoints',
  ],
  [
    'Small circles',
    'circle',
    '100,000 circles of 10 · Everyone gets a turn',
    'Ten neighbors in the viewer list take turns. Even a lone objection gets heard.',
    'Read another circle',
  ],
  [
    'Council',
    'council',
    '10,000 delegates · 100 viewers per delegate',
    'Each group sends its most popular reading to the council. Narrow local wins count as much as landslides.',
    'View another delegation',
  ],
  [
    'Mixed panels',
    'panel',
    '50,000 panels of 20 · Four assigned roles',
    'Each team of five offers an observation, an interpretation, a challenge or a way to check it.',
    'View another panel',
  ],
];
const names = [
  'Mia Chen',
  'Eli Brooks',
  'Nora Patel',
  'Ari Lewis',
  'Sofia Kim',
  'Ray Park',
  'Leo Silva',
  'Maya Shah',
  'Finn Gray',
  'Eden Hall',
  'Ida Moss',
  'Milo Reed',
  'Alia Roy',
  'Tom Vega',
  'Eva Khan',
  'Alex Fox',
  'Rae Lopez',
  'Iris Cole',
  'Sam Ward',
  'Ava Shah',
];
const tints = ['#9bc8ff', '#d0adff', '#ffbc98', '#8fe4d0', '#f6a5cc'];
let i = 16,
  mode = 1,
  batch = 0,
  run = false,
  speed = 1,
  elapsed = 0,
  then = 0,
  interval = 10000;
const viewers = new Uint8Array(1000000),
  counts = new Int32Array(4),
  seats = new Int32Array(4),
  delegates = new Uint8Array(10000);
const rank = (arr) => [0, 1, 2, 3].sort((a, b) => arr[b] - arr[a]);
function poll() {
  counts.fill(0);
  seats.fill(0);
  let seed = 85437 * (i + 1),
    local = [0, 0, 0, 0],
    weights = [0.23, 0.36, 0.25, 0.16];
  for (let g = 0; g < 10000; g++) {
    local.fill(0);
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const tilt = seed >>> 30;
    for (let j = 0; j < 100; j++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const u = seed / 4294967296;
      let v =
        u < 0.2
          ? tilt
          : u < 0.2 + 0.8 * weights[0]
            ? 0
            : u < 0.2 + 0.8 * (weights[0] + weights[1])
              ? 1
              : u < 0.2 + 0.8 * (1 - weights[3])
                ? 2
                : 3;
      viewers[g * 100 + j] = v;
      local[v]++;
      counts[v]++;
    }
    let winner = 0;
    for (let j = 1; j < 4; j++) if (local[j] > local[winner]) winner = j;
    delegates[g] = winner;
    seats[winner]++;
  }
}
const org = $('orgs'),
  timeline = $('ticks');
modes.forEach(([name, icon], k) => {
  let b = document.createElement('button');
  b.innerHTML = svg(icon) + name;
  b.onclick = () => choose(k);
  org.append(b);
});
const ticks = [];
for (let y = 0; y < 7; y++) {
  let el = document.createElement('div');
  el.className = 'year';
  for (let k = 0; k < 5; k++) {
    let n = y * 5 + k,
      b = document.createElement('button');
    b.title = y + 2027 + ' review · ' + scenes[n].year + ' — ' + scenes[n].title;
    b.setAttribute('aria-label', b.title);
    b.onclick = () => seek(n);
    el.append(b);
    ticks.push(b);
  }
  let lab = document.createElement('label');
  lab.innerText = y + 2027;
  el.append(lab);
  timeline.append(el);
}
function photo(n) {
  let sheet = Math.floor(n / 9),
    col = n % 3,
    row = Math.floor((n % 9) / 3);
  return n === 16
    ? 'background-image:url(/public/memory-chorus-assets/cinema.webp)'
    : 'background-image:url(/public/memory-chorus-assets/frames' +
        sheet +
        '.webp);background-size:310% 310%;background-position:' +
        [1, 50, 99][col] +
        '% ' +
        [1, 50, 99][row] +
        '%';
}
function update() {
  let s = scenes[i];
  poll();
  batch = 0;
  field.highlight(-1);
  $('memory').firstElementChild.style.cssText = photo(i);
  $('memory').setAttribute('aria-label', 'Enlarge illustration of ' + s.title);
  $('story').innerHTML =
    '<div class="meta">Fictional memory · ' +
    s.year +
    '<span>' +
    String(i + 1).padStart(2, '0') +
    ' / 35</span></div><h1>' +
    s.title +
    '</h1><p>“' +
    s.scene +
    '”</p>';
  $('prev').disabled = i === 0;
  $('nextButton').disabled = i === 34;
  ticks.forEach((b, n) => {
    b.className = n < i ? 'past' : n === i ? 'now' : '';
    b.setAttribute('aria-pressed', n === i);
  });
  progress();
  thread();
}
function progress() {
  const year = Math.floor(i / 5);
  $('progress').textContent =
    elapsed >= interval && i === 34 ? '7 years complete' : 'Year ' + (year + 1) + ' of 7';
  $('coverage').textContent = 'Memory ' + (i + 1) + ' of 35  ·  1992–2026';
  ticks[i].style.setProperty('--p', (100 * elapsed) / interval + '%');
}
function choose(k) {
  mode = k;
  batch = 0;
  field.change(k);
  thread();
}
const kind = ['Observation', 'Interpretation', 'Counterpoint', 'Follow-up', 'Question'];
function comment(n, j, label, reply = false, special = '') {
  const name = names[(j * 7 + i + batch * 3 + mode * 4) % names.length];
  return (
    '<div class="comment ' +
    (reply ? 'reply' : '') +
    '"><div class="avatar" style="--tint:' +
    tints[n] +
    '">' +
    name
      .split(' ')
      .map((p) => p[0])
      .join('') +
    '</div><div><b>' +
    name +
    '</b><small>' +
    label +
    '</small><p>' +
    (special || lines[i][n] || scenes[i].question) +
    '</p></div></div>'
  );
}
function circleIndex() {
  let g = (i * 3823 + batch * 1799) % 100000;
  // Find a circle with at least three distinct readings for the excerpt.
  for (let k = 0; k < 500; k++, g = (g + 1) % 100000) {
    const order = [...new Set(viewers.slice(g * 10, g * 10 + 10))];
    if (order.length >= 3 && (batch || (order[0] === 0 && order[1] === 1 && order[2] === 3)))
      return [order, g];
  }
  return [[...new Set(viewers.slice(g * 10, g * 10 + 10))], g];
}
function thread() {
  [...org.children].forEach((b, k) => b.setAttribute('aria-pressed', mode === k));
  $('caption').textContent = modes[mode][2];
  let html = '';
  $('shuffle').lastElementChild.textContent = modes[mode][4];
  if (mode === 0) {
    html = rank(counts)
      .slice(0, 3)
      .map((n, j) => comment(n, j, num(counts[n]) + ' votes'))
      .join('');
  } else if (mode === 1) {
    const [order, g] = circleIndex();
    html = order
      .slice(0, 3)
      .map((n, j) => comment(n, j, kind[n], j === 1))
      .join('');
    $('shuffle').title = 'Currently showing circle ' + num(g + 1);
  } else if (mode === 2) {
    let g = (i * 733 + batch * 1111) % 10000,
      local = [0, 0, 0, 0];
    for (let j = g * 100; j < g * 100 + 100; j++) local[viewers[j]]++;
    const n = delegates[g],
      second = rank(local)[1],
      lead = rank(seats)[0];
    html =
      comment(n, 0, 'Delegate · ' + local[n] + '/100 local votes') +
      comment(second, 1, 'Left out · ' + local[second] + '/100', true) +
      comment(
        lead,
        2,
        'Council clerk',
        false,
        'The leading view won ' +
          num(seats[lead]) +
          ' of 10,000 seats. ' +
          (lead === n ? 'Our delegate backed it.' : 'Our delegate backed a different view.'),
      );
  } else {
    const order = [
      [0, 2, 3],
      [0, 1, 3],
      [1, 2, 3],
      [0, 1, 2],
    ][batch % 4];
    html = order
      .map((n, j) =>
        comment(n, j, ['Observer', 'Interpreter', 'Skeptic', 'Researcher', 'Moderator'][n], j === 1),
      )
      .join('');
  }
  $('thread').innerHTML = html;
  if (mode !== 1) $('shuffle').removeAttribute('title');
}
function seek(n) {
  if (n < 0 || n > 34) return;
  pause();
  i = n;
  elapsed = 0;
  update();
}
$('nextButton').onclick = () => seek(i + 1);
$('prev').onclick = () => seek(i - 1);
function pause() {
  run = false;
  $('go').innerHTML = svg('play');
  $('go').setAttribute('aria-label', 'Play review');
}
function play() {
  if (run) return pause();
  if (elapsed >= interval && i === 34) seek(0);
  run = true;
  then = performance.now();
  $('go').innerHTML = svg('pause');
  $('go').setAttribute('aria-label', 'Pause review');
}
$('go').onclick = play;
$('reset').onclick = () => seek(0);
$('speed').onclick = () => {
  speed = speed === 4 ? 0.5 : speed * 2;
  $('speed').innerText = speed + '×';
};
setInterval(() => {
  if (!run) return;
  const t = performance.now();
  elapsed += (t - then) * speed;
  then = t;
  if (elapsed >= interval) {
    if (i === 34) {
      elapsed = interval;
      pause();
    } else {
      i++;
      elapsed -= interval;
      update();
    }
  }
  progress();
}, 80);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.key === 'ArrowLeft') seek(i - 1);
  if (e.key === 'ArrowRight') seek(i + 1);
  if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    play();
  }
});
function modal(html, wide = false) {
  pause();
  field.freeze(true);
  $('content').innerHTML = html;
  $('dialog').className = wide ? 'wide' : '';
  $('dialog').setAttribute('aria-label', $('content').querySelector('h2').textContent);
  $('dialog').showModal();
  $('dialog').scrollTop = 0;
}
$('dialog').onclose = () => field.freeze(false);
$('closeButton').onclick = () => $('dialog').close();
$('dialog').onclick = (e) => {
  if (
    e.target === $('dialog') &&
    !e.target.contains(document.elementFromPoint(e.clientX, e.clientY)?.closest('#content'))
  ) {
    let r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      e.target.close();
  }
};
$('memory').onclick = () =>
  modal(
    '<div class="overline">Fictional scene · ' +
      scenes[i].year +
      '</div><h2>' +
      scenes[i].title +
      '</h2><div class="photo" style="' +
      photo(i) +
      '"></div><h3>' +
      scenes[i].question +
      '</h3><p>' +
      scenes[i].scene +
      '</p>',
  );
$('shuffle').onclick = () => {
  if (mode === 0) {
    modal(
      '<div class="overline">Open forum · ' +
        scenes[i].year +
        '</div><h2>All four viewpoints</h2>' +
        rank(counts)
          .map((n, j) => comment(n, j, num(counts[n]) + ' votes'))
          .join('') +
        '<h3>One vote per viewer</h3><p>These are simulated preferences. A popular interpretation can still be wrong.</p>',
    );
    return;
  }
  batch++;
  thread();
};
$('versus').onclick = () => {
  let top = rank(counts)[0],
    lead = rank(seats)[0],
    order = circleIndex()[0];
  let heard = 0;
  for (let g = 0; g < viewers.length; g += 10) {
    let seen = 0,
      total = 0;
    for (let j = g; j < g + 10 && total < 3; j++) {
      let n = viewers[j];
      if (n === 3) {
        heard++;
        break;
      }
      if (!(seen & (1 << n))) {
        total++;
        seen |= 1 << n;
      }
    }
  }
  const stats = [
    rank(counts).indexOf(3) < 3 ? 'Shown in the top three' : 'Below the top three',
    (heard / 1000).toFixed(1) + '% of circle excerpts',
    (seats[3] / 100).toFixed(1) + '% of delegate seats',
    'One research role per panel',
  ];
  let examples = [
    ['The leading view gets ' + num(counts[top]) + ' votes.', lines[i][top]],
    ['Here’s a response from one circle.', lines[i][order[0]]],
    ['This reading leads with ' + num(seats[lead]) + ' seats.', lines[i][lead]],
    ['A researcher proposes a next step.', lines[i][3]],
  ];
  modal(
    '<div class="overline">Same memory · ' +
      scenes[i].year +
      '</div><h2>' +
      scenes[i].question +
      '</h2><p>Follow the research suggestion through each format. ' +
      num(counts[3]) +
      ' of one million viewers back it in this simulation.</p><div class="compareGrid">' +
      modes
        .map(
          ([label, icon, caption, desc], k) =>
            '<article><h3>' +
            svg(icon) +
            label +
            '</h3><div class="marker">Follow-up · ' +
            stats[k] +
            '</div><p>' +
            desc +
            ' ' +
            examples[k][0] +
            '</p><blockquote>“' +
            examples[k][1] +
            '”</blockquote><button data-mode="' +
            k +
            '">View ' +
            label.toLowerCase() +
            '</button></article>',
        )
        .join('') +
      '</div>',
    true,
  );
  $('content')
    .querySelectorAll('button')
    .forEach(
      (b) =>
        (b.onclick = () => {
          $('dialog').close();
          choose(+b.dataset.mode);
        }),
    );
};
$('how').onclick = () =>
  modal(`<div class="overline">About the simulation</div><h2>One life, a million readings</h2>
<p>Mara grew up in a seaside cinema called the Marlow. Explore her fictional memories through 35 illustrated scenes, one for each year from 1992 to 2026. All voices and images are invented.</p>
<h3>Seven years of review</h3><p>The demo opens near the midpoint of the archive. Use the circular arrow to return to 1992, then press play. You can also pick any segment on the timeline. Each review year covers five years of Mara’s life, from January 2027 through December 2033. At 1× each scene lasts ten seconds. Use the left and right keys to step through scenes. Click the image to look closer.</p>
<h3>What the dots mean</h3><p>Each of 10,000 dots stands for 100 simulated viewers. The shapes illustrate how people are organized. Individual clusters combine many groups, and color is decorative.</p>
<h3>How comments are selected</h3><p>Each scene has four scripted responses. The model assigns one preference per viewer, using a seeded draw with base weights of 23%, 36%, 25% and 16%. In each neighborhood of 100, one randomly chosen response gets 20% of the draws and the other 80% follow the base weights.</p>
<h3>Change the rules</h3><p>The forum ranks votes. Circles show the first three distinct readings in groups of ten. The opening example is selected to include an observation, an interpretation and a follow-up. Each council delegate sends a local plurality, breaking ties by script order. Mixed panels rotate assigned roles, with three of the four roles shown in each excerpt. Names illustrate speaking turns.</p>
<h3>Limits</h3><p>These examples demonstrate selection effects. The timeline is an assumption, and the votes are synthetic. This simulation cannot access memories or establish what actually happened.</p>`);
$('policy').onclick = () =>
  modal(`<div class="overline">Draft proposal · January 1, 2027</div><h2>Voluntary memory sharing</h2><p>The goal is to allow people to invite an audience to review scenes they choose to share, starting January 1, 2027. This date is a policy target. The demo has no legal effect.</p>
<h3>Permission for each scene</h3><p>The person sharing a memory chooses the audience, purpose and time limit. Anyone identifiable must agree or be removed from the scene. No compelled sharing.</p>
<h3>A right to stop</h3><p>Participants can withdraw permission, stop future playback and request deletion. Before sharing, explain that other people may remember or copy what they see.</p>
<h3>Limits on use</h3><p>Prohibit resale, redistribution and use for employment, insurance or policing. Provide access logs, independent oversight and a way to dispute interpretations.</p>
<h3>Review the pilot</h3><p>Revisit permission each year. At the end of 2033, publish a privacy audit and close access unless participants explicitly renew it. This fictional demo collects no personal memories.</p>`);
update();

// The shared Helios launcher normally floats above the last timeline segments.
document.addEventListener('DOMContentLoaded', () => {
  const launcher = $('idea-delivery-launcher');
  if (launcher) {
    document.querySelector('aside').append(launcher);
    launcher.addEventListener('click', pause);
  }
});
