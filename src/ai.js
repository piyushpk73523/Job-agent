const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function gemini(prompt) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
      }),
    });
    if (r.status === 429 || r.status >= 500) { await sleep(20000 * (attempt + 1)); continue; }
    if (!r.ok) throw new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const data = await r.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return JSON.parse(text.replace(/^```json|```$/g, '').trim());
  }
  throw new Error('Gemini: too many retries');
}

export function scoreJob(job, resume) {
  return gemini(`You are screening jobs for a fresher/junior MERN & Full Stack developer.
Score how well this job fits the candidate, 0-100. Be strict:
- Penalise jobs needing more than 2 years of experience, or a different main stack.
- Reward MERN / React / Node.js / Full Stack roles that accept freshers or 0-2 years.
- Location must be India, or remote that allows India.
Return JSON only: {"score": <int>, "reason": "<one short line>"}

CANDIDATE RESUME:
${resume}

JOB:
Title: ${job.title}
Company: ${job.company}
Location: ${job.location}
Description: ${job.description.slice(0, 3500)}`);
}

export function writeEmail(job, resume, name) {
  return gemini(`Write a short cold email from a junior developer to a recruiter about ONE specific opening.
Rules:
- 90-130 words, plain text, no emojis, no buzzwords, no flattery, no placeholders.
- Use ONLY facts that appear in the RESUME. Never invent numbers, employers or skills.
- Mention the exact role title and company. Pick the 2 proof points (project, internship or skill) most relevant to this job.
- Say the CV is attached. End with one simple ask (to be considered / happy to share more).
- Do NOT include a greeting line or a signature; both are added separately.
Return JSON only: {"subject": "<specific subject line>", "body": "<email body>"}

CANDIDATE NAME: ${name}
RESUME:
${resume}

JOB:
Title: ${job.title}
Company: ${job.company}
Location: ${job.location}
Description: ${job.description.slice(0, 2500)}`);
}
