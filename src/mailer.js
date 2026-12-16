import nodemailer from 'nodemailer';
import MailComposer from 'nodemailer/lib/mail-composer/index.js';
import { ImapFlow } from 'imapflow';
import { config } from './config.js';

const user = () => process.env.GMAIL_USER;
const pass = () => process.env.GMAIL_APP_PASSWORD;

function smtp() {
  return nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: user(), pass: pass() } });
}

function build(opts) {
  return new Promise((res, rej) => new MailComposer(opts).compile().build((e, m) => (e ? rej(e) : res(m))));
}

async function saveDraft(opts) {
  const raw = await build(opts);
  const client = new ImapFlow({ host: 'imap.gmail.com', port: 993, secure: true, auth: { user: user(), pass: pass() }, logger: false });
  await client.connect();
  try {
    const boxes = await client.list();
    const drafts = boxes.find(b => b.specialUse === '\\Drafts')?.path || '[Gmail]/Drafts';
    await client.append(drafts, raw, ['\\Draft']);
  } finally { await client.logout(); }
}

// Sends the cold email, or saves it as a Gmail draft, depending on MODE.
export async function deliver({ to, subject, text }) {
  const opts = {
    from: `${config.candidate.name} <${user()}>`, to, subject, text,
    attachments: [{ filename: config.candidate.attachName, path: config.candidate.resumeFile }],
  };
  if (config.dryRun) return console.log(`\n--- DRY RUN: would ${config.mode} to ${to}\nSubject: ${subject}\n${text}\n`);
  if (config.mode === 'send') await smtp().sendMail(opts);
  else await saveDraft(opts);
}

// Always sent to yourself: jobs that matched but had no recruiter email, plus today's summary.
export async function sendSummary(subject, text) {
  if (config.dryRun) return console.log(`\n--- DRY RUN SUMMARY\n${subject}\n${text}`);
  await smtp().sendMail({ from: user(), to: user(), subject, text });
}
