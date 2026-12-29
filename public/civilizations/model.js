// Hypothetical scenarios for Helios. All targets and feedbacks are design
// assumptions for a thought experiment, not estimates of real societies.
export const philosophies = [
  'Humanism', 'Technocracy', 'Ecologism', 'Liberalism', 'Collectivism',
  'Stoicism', 'Libertarianism', 'Mutualism', 'Egalitarianism', 'Traditionalism'
];
export const metrics = ['Freedom', 'Equality', 'Prosperity', 'Stability', 'Ecology'];

// Institutional targets in metric order. A row describes one imagined
// interpretation of the philosophy, not the only way to put it into practice.
const targets = [
  [83, 82, 69, 68, 63],
  [54, 66, 91, 83, 65],
  [61, 74, 55, 73, 96],
  [89, 65, 81, 67, 56],
  [50, 89, 67, 86, 68],
  [69, 66, 55, 89, 78],
  [96, 44, 89, 54, 57],
  [85, 77, 60, 61, 78],
  [69, 96, 61, 64, 69],
  [49, 60, 73, 96, 74]
];
const institutions = [
  'A citizen jury reviews laws for harm to human dignity.',
  'Elected engineers must publish the evidence behind each law.',
  'River and forest guardians hold seats in parliament.',
  'An independent court defends speech and civil rights.',
  'Workers vote on a common production plan.',
  'Public servants take vows of moderation and restraint.',
  'Residents opt into a legal code by private contract.',
  'Cooperatives govern through a council of delegates.',
  'A rotating assembly gives every resident an equal turn.',
  'Elders interpret a charter passed down by each generation.'
];

// Each column changes one flagship policy across all ten institutions.
const policies = [
  [[14,-2,-4,-4,-3], 'Citizens can veto any use of their personal data.',
    'Privacy protections slow coordinated emergency responses.'],
  [[0,13,-7,4,-3], 'Every neighborhood has a free clinic staffed around the clock.',
    'Universal care draws workers and investment away from other industries.'],
  [[4,-10,14,-3,-5], 'Anyone can open a business overnight without a permit.',
    'New firms thrive, but wealth concentrates and pollution is harder to control.'],
  [[-5,-2,-1,14,-2], 'Every adult serves a year in the disaster reserve.',
    'The reserve responds quickly, at the cost of a year of personal choice.'],
  [[-5,2,-11,0,15], 'Half the land is set aside for wild habitat.',
    'Land for new homes and farms becomes scarce.'],
  [[5,9,-5,1,-4], 'A tax on production funds a basic income for every resident.',
    'People can refuse poor jobs, while investment in new production slows.'],
  [[-9,-5,13,6,-3], 'A public algorithm assigns jobs to match demand.',
    'Fewer jobs go unfilled, but workers lose control over their careers.'],
  [[10,-5,0,-8,10], 'Towns manage their own food forests and local currencies.',
    'Wealthier towns can weather shocks that poorer towns cannot.'],
  [[-4,-3,4,-4,12], 'A household levy builds a shared clean power grid.',
    'Flat fees strain low-income households during the energy transition.'],
  [[-6,6,4,5,-8], 'Mining royalties fund public housing and shared transit.',
    'Affordable housing depends on continued extraction from fragile landscapes.']
];
const names = [
  'Ithaca Lumia Mira Tilia Eden Solara Vela Elara Lyra Amity',
  'Aether Vector Axion Helix Ion Cobalt Praxis Zenith Neoma Flux',
  'Thalia Verdant Willow Canopy Sylva Gaia Astra Moss Terra Delta',
  'Libera Aurora Meridian Atlas Isla Vega Civitas Sola Iris Zephyr',
  'Concord Arcadia Forge Bastion Grove Haven Forma Kinship Ember Alloy',
  'Sage Senna Flint Petra Juniper Eos Onyx Laurel Cinder Marble',
  'Frontier Nova Quasar Anchor Lark Halcyon Kestrel Roam Helia Argent',
  'Mosaic Flora Arbor Reef Thicket Hearth Tidal Lucent Pollen Quartz',
  'Equinox Harmony Orbis Solace Meadow Unity Truce Cirrus Lumen Opal',
  'Heritage Cedar Crown Citadel Linden Estia Aegis Vale Amber Granite'
].flatMap(row => row.split(' '));

export const worlds = names.map((name, id) => {
  const philosophy = Math.floor(id / policies.length);
  const [, law, tradeoff] = policies[id % policies.length];
  return {id, name, philosophy, policy: institutions[philosophy] + ' ' + law, tradeoff};
});

const clamp = x => Math.max(0, Math.min(100, x));
function advance(world, year, scores) {
  const [freedom, equality, prosperity, stability, ecology] = scores;
  const policy = policies[world.id % policies.length][0];
  const goal = targets[world.philosophy];
  const next = scores.map((value, i) =>
    value + 0.12 * (goal[i] + policy[i] * Math.min(1, year / 15) - value)
  );

  // Small feedbacks make the next year depend on the previous state.
  next[2] += 0.018 * (freedom - 65);
  next[3] += 0.022 * (equality - 65);
  next[4] -= 0.025 * (prosperity - 65);

  // The same events reach every world. Recovery depends on its prior choices.
  if (year >= 8 && year <= 11) {
    next[2] -= 0.09 * (100 - stability); // supply shock
    next[3] -= 0.05 * (100 - equality);
  }
  if (year >= 22 && year <= 25) {
    next[2] += 0.05 * prosperity; // automation boom
    next[1] -= 0.08 * (100 - equality);
  }
  if (year >= 37 && year <= 41) {
    next[2] -= 0.095 * (100 - ecology); // heat wave
    next[3] -= 0.06 * (100 - ecology);
  }
  return next.map(clamp);
}

// Public preferences change the ballot, never the previously simulated worlds.
const history = worlds.map(world => {
  const years = [metrics.map(() => 50)];
  for (let t = 1; t <= 50; t++) years.push(advance(world, t, years[t-1]));
  return years;
});

// Split each cohort's attention across five priorities by drawing four
// breakpoints on [0,1]. A fixed seed makes every replay reproducible.
let seed = 421;
const draw = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
const preferences = Array.from({length: 1000}, () => {
  const cuts = [0, draw(), draw(), draw(), draw(), 1].sort((a,b) => a-b);
  return metrics.map((_, i) => cuts[i+1] - cuts[i]);
});

const population = 8_000_000_000;
const temperature = 1;

export function simulate(year = 50, weights = [1, 1, 1, 1, 1]) {
  year = Math.max(0, Math.min(50, Math.round(year)));
  const priorities = metrics.map((_, i) => Math.max(0, Math.min(2, weights[i] ?? 1)));
  if (priorities.every(x => x === 0)) priorities.fill(1);
  const scores = history.map(path => path[year]);
  const support = new Float64Array(worlds.length);
  const chance = new Float64Array(worlds.length);
  for (const group of preferences) {
    const p = group.map((weight, i) => weight * priorities[i]);
    const scale = temperature * (p[0] + p[1] + p[2] + p[3] + p[4]);
    let sum = 0;
    // Multinomial logit: even close alternatives can win some first choices.
    for (let i = 0; i < scores.length; i++) {
      const s = scores[i];
      chance[i] = Math.exp((s[0]*p[0]+s[1]*p[1]+s[2]*p[2]+s[3]*p[3]+s[4]*p[4])/scale);
      sum += chance[i];
    }
    for (let i = 0; i < scores.length; i++) {
      support[i] += chance[i] / sum * (population / preferences.length);
    }
  }

  // Largest remainders preserve exactly eight billion integer votes.
  let left = population;
  const result = scores.map((s, id) => {
    const votes = Math.floor(support[id]);
    left -= votes;
    return {scores: s.slice(), votes};
  });
  const byRemainder = worlds.map(w => w.id).sort((a,b) =>
    (support[b] - result[b].votes) - (support[a] - result[a].votes) || a-b
  );
  for (let i = 0; i < left; i++) result[byRemainder[i]].votes++;
  return result;
}
