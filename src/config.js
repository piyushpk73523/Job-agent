// ====== EDIT THIS FILE TO MATCH YOU ======
export const config = {
  mode: process.env.MODE || 'draft',            // 'draft' (safe) or 'send'
  dryRun: !!process.env.DRY_RUN,                // prints only, nothing sent or saved as draft
  threshold: Number(process.env.MATCH_THRESHOLD) || 70,
  maxScorePerRun: 25,                           // Gemini calls per run (free-tier friendly)
  maxEmailsPerRun: Number(process.env.MAX_EMAILS_PER_RUN) || 8,   // x4 runs/day = ~32/day max
  maxHunterPerRun: Number(process.env.HUNTER_MAX_PER_RUN ?? 1),   // Hunter free = 25 lookups/month
  recontactCompanyDays: 30,

  titleInclude: ['mern', 'full stack', 'fullstack', 'full-stack', 'react', 'node', 'javascript',
    'frontend', 'front-end', 'front end', 'backend', 'back-end', 'back end', 'web developer',
    'software engineer', 'software developer', 'sde'],
  titleExclude: ['senior', 'sr.', 'sr ', 'lead', 'principal', 'staff', 'manager', 'architect',
    'director', 'head of', 'devops', 'data scientist', 'android', 'ios', '.net', 'php',
    'salesforce', 'sap ', 'java ', 'python'],

  adzunaQueries: ['mern stack developer', 'full stack developer', 'react developer', 'node.js developer'],
  adzunaWhere: ['', 'Pune'],                    // '' = all India

  // Optional: company career boards. Add the company's board token/slug.
  greenhouse: [],   // e.g. ['postman']  -> boards-api.greenhouse.io/v1/boards/postman/jobs
  lever: [],        // e.g. ['cred']     -> api.lever.co/v0/postings/cred

  candidate: {
    name: 'Piyush Kumar',
    phone: '+91-XXXXXXXXXX',
    links: ['LinkedIn: https://linkedin.com/in/YOUR-ID', 'GitHub: https://github.com/YOUR-ID', 'Portfolio: https://YOUR-SITE'],
    resumeFile: 'resume.pdf',                   // put your CV PDF in the repo root
    attachName: 'Piyush_Kumar_Resume.pdf',
  },
};
