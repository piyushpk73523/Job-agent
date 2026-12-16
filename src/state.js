import fs from 'node:fs';
const FILE = 'data/state.json';
const DAY = 864e5;

export function loadState() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); }
  catch { return { jobs: {}, contacted: {}, companies: {} }; }
}

export function saveState(s) {
  const now = Date.now();
  for (const [k, days] of [['jobs', 60], ['contacted', 180], ['companies', 60]])
    for (const id of Object.keys(s[k])) if (now - s[k][id] > days * DAY) delete s[k][id];
  fs.mkdirSync('data', { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(s, null, 1));
}
