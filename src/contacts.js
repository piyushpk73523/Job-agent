const EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const BAD = /^(no-?reply|donotreply|support|info|help|privacy|abuse|admin|sales|press|billing|legal|security)@/i;
const PREFER = /(hr|career|careers|job|jobs|recruit|talent|hiring|people)/i;

// 1) Emails the job post itself publishes (most reliable and the most welcome).
export function emailFromText(text = '') {
  const found = [...new Set((text.match(EMAIL) || []).map(e => e.toLowerCase()))]
    .filter(e => !BAD.test(e) && !/\.(png|jpe?g|gif|svg|webp)$/.test(e));
  if (!found.length) return null;
  const best = found.find(e => PREFER.test(e.split('@')[0])) || found[0];
  return { email: best, name: null, via: 'job post' };
}

// 2) Hunter.io free tier (25 lookups/month). Only returns published/verified addresses; never guesses.
export async function hunterLookup(company) {
  const key = process.env.HUNTER_API_KEY;
  if (!key || !company) return null;
  const q = new URLSearchParams({ company, department: 'hr', limit: '5', api_key: key });
  const r = await fetch(`https://api.hunter.io/v2/domain-search?${q}`);
  if (!r.ok) { console.warn('Hunter error', r.status); return null; }
  const emails = (await r.json()).data?.emails || [];
  const good = emails
    .filter(e => (e.confidence ?? 0) >= 80 && e.verification?.status !== 'invalid')
    .sort((a, b) => (b.confidence ?? 0) - (a.confidence ?? 0));
  const e = good[0];
  return e ? { email: e.value.toLowerCase(), name: e.first_name || null, via: 'Hunter' } : null;
}
