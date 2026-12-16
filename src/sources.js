import { config } from './config.js';

const strip = (h = '') => h.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

async function getJson(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'job-agent/1.0' } });
  if (!r.ok) throw new Error(`${r.status} ${url.split('?')[0]}`);
  return r.json();
}

const OK_LOC = /india|pune|worldwide|anywhere|asia|apac|global/i;

async function remotive() {
  const d = await getJson('https://remotive.com/api/remote-jobs?category=software-dev&limit=150');
  return d.jobs.map(j => ({
    id: `remotive:${j.id}`, source: 'Remotive', title: j.title, company: j.company_name,
    location: j.candidate_required_location || 'Remote', url: j.url, description: strip(j.description),
    locationOk: !j.candidate_required_location || OK_LOC.test(j.candidate_required_location),
  }));
}

async function arbeitnow() {
  const d = await getJson('https://www.arbeitnow.com/api/job-board-api');
  return d.data.map(j => ({
    id: `arbeitnow:${j.slug}`, source: 'Arbeitnow', title: j.title, company: j.company_name,
    location: j.location || '', url: j.url, description: strip(j.description),
    locationOk: OK_LOC.test(`${j.location} ${(j.tags || []).join(' ')}`),
  }));
}

async function adzuna() {
  const { ADZUNA_APP_ID: id, ADZUNA_APP_KEY: key } = process.env;
  if (!id || !key) return [];
  const out = [];
  for (const what of config.adzunaQueries) {
    for (const where of config.adzunaWhere) {
      const q = new URLSearchParams({ app_id: id, app_key: key, results_per_page: '50',
        what, sort_by: 'date', max_days_old: '3', 'content-type': 'application/json' });
      if (where) q.set('where', where);
      try {
        const d = await getJson(`https://api.adzuna.com/v1/api/jobs/in/search/1?${q}`);
        for (const j of d.results || []) out.push({
          id: `adzuna:${j.id}`, source: 'Adzuna', title: j.title, company: j.company?.display_name || '',
          location: j.location?.display_name || 'India', url: j.redirect_url, description: strip(j.description),
          locationOk: true,
        });
      } catch (e) { console.warn('Adzuna query failed:', e.message); }
    }
  }
  return out;
}

async function greenhouse() {
  const out = [];
  for (const t of config.greenhouse) {
    try {
      const d = await getJson(`https://boards-api.greenhouse.io/v1/boards/${t}/jobs?content=true`);
      for (const j of d.jobs) out.push({
        id: `gh:${t}:${j.id}`, source: `Greenhouse/${t}`, title: j.title, company: t,
        location: j.location?.name || '', url: j.absolute_url, description: strip(j.content || ''),
        locationOk: /india|pune|remote|anywhere/i.test(j.location?.name || ''),
      });
    } catch (e) { console.warn('Greenhouse failed:', t, e.message); }
  }
  return out;
}

async function lever() {
  const out = [];
  for (const t of config.lever) {
    try {
      const d = await getJson(`https://api.lever.co/v0/postings/${t}?mode=json`);
      for (const j of d) out.push({
        id: `lever:${t}:${j.id}`, source: `Lever/${t}`, title: j.text, company: t,
        location: j.categories?.location || '', url: j.hostedUrl, description: j.descriptionPlain || '',
        locationOk: /india|pune|remote|anywhere/i.test(j.categories?.location || ''),
      });
    } catch (e) { console.warn('Lever failed:', t, e.message); }
  }
  return out;
}

export async function fetchAll() {
  const results = await Promise.allSettled([remotive(), arbeitnow(), adzuna(), greenhouse(), lever()]);
  const jobs = [];
  results.forEach((r, i) => {
    const name = ['Remotive', 'Arbeitnow', 'Adzuna', 'Greenhouse', 'Lever'][i];
    if (r.status === 'fulfilled') { console.log(`${name}: ${r.value.length} jobs`); jobs.push(...r.value); }
    else console.warn(`${name} failed:`, r.reason?.message);
  });
  return jobs;
}
