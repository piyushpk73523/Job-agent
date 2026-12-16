Job Agent

An agent that finds jobs matching your CV, looks for the recruiter's email, and writes a personalised cold email with your CV attached. It saves each email as a Gmail draft for you to review (or sends it, if you switch the mode).

How it works

Every run (every 6 hours on GitHub Actions, or whenever you start it):

Fetch new jobs from Remotive, Arbeitnow and Adzuna India (plus optional Greenhouse / Lever company boards).
Filter by title keywords and location, so the AI is not used on obvious mismatches.
Score each remaining job from 0 to 100 against resume.txt using Gemini.
Find a recruiter email for jobs scoring 70 or more: first from the job post itself, then from Hunter.io (optional).
Write a short cold email for that job and save it as a Gmail draft (or send it) with your CV attached.
Summarise: you get an email listing matched jobs that had no recruiter email, with apply links.

It never emails the same address twice, and never the same company within 30 days.

Project structure
File	Purpose
src/index.js	Main flow
src/config.js	Your settings: keywords, searches, limits, name, phone, links
src/sources.js	Job sources
src/ai.js	Gemini scoring and email writing prompts
src/contacts.js	Finds recruiter emails
src/mailer.js	Gmail drafts and sending
src/state.js	Remembers jobs and emails already handled (data/state.json)
resume.txt	Your CV as plain text. The AI uses only what is in this file
resume.pdf	The CV attached to every email
.github/workflows/agent.yml	The schedule
Setup
1. Requirements
Node.js 20 or higher (node -v to check)
A Gmail account with 2-Step Verification on
2. Install
npm install
3. Keys
Key	Where to get it	Required
GEMINI_API_KEY	aistudio.google.com/apikey	Yes
GMAIL_USER	The Gmail address your emails are sent from	Yes
GMAIL_APP_PASSWORD	myaccount.google.com/apppasswords (16 letters, no spaces)	Yes
ADZUNA_APP_ID, ADZUNA_APP_KEY	developer.adzuna.com	Recommended
HUNTER_API_KEY	hunter.io (free plan is about 25 lookups per month)	Optional

The App Password must be created in the same account as GMAIL_USER. IMAP must be enabled in Gmail (Settings, Forwarding and POP/IMAP) so drafts can be saved.

4. Make your own .env

Copy .env.example to .env and fill it in:

GEMINI_API_KEY=
GMAIL_USER=
GMAIL_APP_PASSWORD=
ADZUNA_APP_ID=
ADZUNA_APP_KEY=
HUNTER_API_KEY=
HUNTER_MAX_PER_RUN=2
GEMINI_MODEL=gemini-3.5-flash-lite
MODE=draft

No quotes and no spaces around =. Save the file. Never upload .env or share its contents.

5. Personalise
Replace resume.txt with the text of your CV, and put your CV PDF in the project root as resume.pdf.
Edit src/config.js: your name, phone, links, and the keyword lists.
If you are not a MERN / Full Stack developer, also change adzunaQueries, titleInclude and titleExclude, and the scoring prompt in src/ai.js.
Running
Test first (nothing is sent or saved)

Add DRY_RUN=1 to .env, then:

node --env-file=.env src/index.js

It prints each job's score and the emails it would write. Read them and check that they sound like you and contain nothing that is not in your CV.

Real run

Remove DRY_RUN=1 and run the same command. Emails appear in your Gmail Drafts.

Modes
MODE=draft (default): saves emails as drafts. You review and press send.
MODE=send: sends automatically. Use this only after you have checked the draft quality for a while.
Run it automatically (GitHub Actions, free)
Create a private GitHub repository and push this project. A private repo is important, because your CV is in it.
In the repo, open Settings, Secrets and variables, Actions, and add these secrets: GEMINI_API_KEY, GMAIL_USER, GMAIL_APP_PASSWORD, ADZUNA_APP_ID, ADZUNA_APP_KEY, HUNTER_API_KEY.
Optional variables (same page, Variables tab): MODE (draft or send).
Open the Actions tab, choose job-agent, and click Run workflow to test. After that it runs every 6 hours.

The workflow saves data/state.json back to the repo after each run so jobs are never repeated.

Limits and safety
Cold emails are capped at 8 per run (about 32 a day). Keep it low. Many similar emails can get your Gmail flagged as spam.
The agent never guesses email addresses. It uses only addresses published in the job post or verified by Hunter.
Jobs on LinkedIn, Naukri and Indeed are not fetched, because they have no free legal API. Turn on their email alerts and apply to those manually.
Check the emails for accuracy. You are responsible for what gets sent in your name.
Troubleshooting
Problem	Fix
Gemini 403	The key is empty or not saved in .env, or it was created in a restricted account. Make a new key
Gemini 404 ... model no longer available	Set GEMINI_MODEL in .env to the model named in the error message
Gemini 429	Rate limit. The agent waits and retries. Lower maxScorePerRun in src/config.js if it keeps happening
Adzuna: 0 jobs	The Adzuna keys are missing or not saved
no recruiter email found	Normal for most jobs. Add a Hunter key, or apply manually using the link in the summary email
Drafts do not appear	Check IMAP is enabled in Gmail and the App Password belongs to GMAIL_USER
node or git not recognised	Install it, then restart VS Code
Same job in two summaries	Run the latest index.js, which removes duplicate company and title pairs