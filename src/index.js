import fs from 'node:fs';
import { config as C } from './config.js';
import { fetchAll } from './sources.js';
import { scoreJob, writeEmail } from './ai.js';
import { emailFromText, hunterLookup } from './contacts.js';
import { deliver, sendSummary } from './mailer.js';
import { loadState, saveState } from './state.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const DAY = 864e5;
const resume = fs.readFileSync('resume.txt', 'utf8');
const state = loadState();
const now = Date.now();
const norm = s => (s || '').toLowerCase().trim();

const titleOk = t => {
  t = norm(t);
  return C.titleInclude.some(w => t.includes(w)) && !C.titleExclude.some(w => (t + ' ').includes(w));
};

// ---- 1. Fetch + cheap filters (no AI used yet)
// const all = await fetchAll();
const seenKeys = new Set();
const all = (await fetchAll()).filter(j => {
  const k = `${norm(j.company)}|${norm(j.title)}`;
  if (seenKeys.has(k)) return false;
  seenKeys.add(k);
  return true;
});

const fresh = [];
for (const j of all) {
  if (state.jobs[j.id]) continue;
  if (!j.locationOk || !titleOk(j.title)) { state.jobs[j.id] = now; continue; }
  j.postEmail = emailFromText(j.description);
  fresh.push(j);
}
// Jobs that publish a recruiter email go first: best chance of a real reply.
fresh.sort((a, b) => Number(!!b.postEmail) - Number(!!a.postEmail));
console.log(`${all.length} fetched, ${fresh.length} new candidates`);

// ---- 2. Score against resume
const matched = [];
for (const job of fresh.slice(0, C.maxScorePerRun)) {
  try {
    const { score, reason } = await scoreJob(job, resume);
    state.jobs[job.id] = now;
    console.log(`${String(score).padStart(3)}  ${job.title} @ ${job.company}  (${reason})`);
    if (score >= C.threshold) matched.push({ ...job, score, reason });
  } catch (e) { console.warn('Scoring failed (will retry next run):', job.title, e.message); }
  await sleep(6000); // stay under free-tier rate limits
}
matched.sort((a, b) => b.score - a.score);

// ---- 3. Find recruiter email, write + deliver cold email
let emailed = 0, hunterUsed = 0;
const notEmailed = [];
for (const job of matched) {
  const co = norm(job.company);
  if (emailed >= C.maxEmailsPerRun) { notEmailed.push({ job, why: 'daily cap reached' }); continue; }
  if (state.companies[co] && now - state.companies[co] < C.recontactCompanyDays * DAY) {
    notEmailed.push({ job, why: 'already contacted this company recently' }); continue;
  }
  let contact = job.postEmail;
  if (!contact && hunterUsed < C.maxHunterPerRun) { hunterUsed++; contact = await hunterLookup(job.company); }
  if (!contact) { notEmailed.push({ job, why: 'no recruiter email found' }); continue; }
  if (state.contacted[contact.email]) { notEmailed.push({ job, why: `already emailed ${contact.email}` }); continue; }

  try {
    const { subject, body } = await writeEmail(job, resume, C.candidate.name);
    const greeting = contact.name ? `Hi ${contact.name},` : 'Hello Hiring Team,';
    const signature = `\n\nRegards,\n${C.candidate.name}\n${C.candidate.phone}\n${C.candidate.links.join('\n')}`;
    await deliver({ to: contact.email, subject, text: `${greeting}\n\n${body}${signature}` });
    state.contacted[contact.email] = now;
    state.companies[co] = now;
    emailed++;
    console.log(`${C.mode.toUpperCase()} -> ${contact.email} (${contact.via}) | ${job.title} @ ${job.company}`);
  } catch (e) { console.warn('Email step failed:', job.title, e.message); }
  await sleep(6000);
}

// ---- 4. Summary to yourself (apply manually where no recruiter email was found)
if (matched.length || emailed) {
  const lines = [`Mode: ${C.mode} | emails ${C.mode === 'send' ? 'sent' : 'drafted'}: ${emailed}`, ''];
  if (notEmailed.length) {
    lines.push('Matched jobs you should apply to manually:');
    for (const { job, why } of notEmailed)
      lines.push(`- [${job.score}] ${job.title} @ ${job.company} (${job.location}) - ${why}\n  ${job.url}`);
  }
  await sendSummary(`Job agent: ${matched.length} matches, ${emailed} cold emails`, lines.join('\n'));
}

if (!C.dryRun) saveState(state);
console.log(`Done. matched=${matched.length} emailed=${emailed}`);
