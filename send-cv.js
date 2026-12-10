#!/usr/bin/env node
// Sends the same job-application email (with CV attached) to each address, one by one.
//
// Usage:
//   node send-cv.js hr@company.com jobs@other.com
//   node send-cv.js --file emails.txt
//   node send-cv.js --dry-run --file emails.txt     (preview only, nothing is sent)
//
// Required env vars:
//   GMAIL_USER          e.g. abdallahsamirhussain@gmail.com
//   GMAIL_APP_PASSWORD  16-char Google App Password (https://myaccount.google.com/apppasswords)

const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");

const CV_PATH =
  process.env.CV_PATH ||
  path.join(process.env.USERPROFILE || process.env.HOME, "Downloads", "Abdalla_Samir_Mobile_Frontend_Developer_CV.pdf");
const DELAY_MS = Number(process.env.DELAY_MS || 5000); // pause between emails to avoid spam flags

const SUBJECT = "Senior Flutter and React developer";

const BODY = `Dear Hiring Team,

I hope you are doing well.

I am reaching out to express my interest in potential software development opportunities within your organization.

I have professional experience in Flutter development, building scalable mobile applications, integrating REST APIs, and implementing clean architecture and efficient state management solutions. I also have experience with React and web development.

Please find my CV attached for your consideration. I would welcome the opportunity to discuss how my skills and experience could contribute to your team.

Thank you for your time and consideration.

Best regards,
Abdalla Samir
Senior Flutter and React Developer`;

function parseArgs(argv) {
  const emails = [];
  let dryRun = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry-run") dryRun = true;
    else if (a === "--file") {
      const file = argv[++i];
      if (!file) throw new Error("--file needs a path");
      emails.push(...fs.readFileSync(file, "utf8").split(/[\s,;]+/));
    } else emails.push(...a.split(/[,;]+/));
  }
  return { emails, dryRun };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const { emails: raw, dryRun } = parseArgs(process.argv.slice(2));

  const seen = new Set();
  const emails = [];
  for (const e of raw.map((s) => s.trim()).filter(Boolean)) {
    const key = e.toLowerCase();
    if (!EMAIL_RE.test(e)) { console.warn(`Skipping invalid address: ${e}`); continue; }
    if (seen.has(key)) continue;
    seen.add(key);
    emails.push(e);
  }

  if (emails.length === 0) {
    console.error("No valid emails given.\nUsage: node send-cv.js [--dry-run] [--file emails.txt] email1 email2 ...");
    process.exit(1);
  }
  if (!fs.existsSync(CV_PATH)) {
    console.error(`CV not found at: ${CV_PATH}\nSet CV_PATH to the correct file.`);
    process.exit(1);
  }

  console.log(`Recipients (${emails.length}):\n  ${emails.join("\n  ")}`);
  console.log(`Attachment: ${CV_PATH}`);

  if (dryRun) {
    console.log(`\n--- DRY RUN: nothing sent ---\nSubject: ${SUBJECT}\n\n${BODY}`);
    return;
  }

  const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
    console.error("Set GMAIL_USER and GMAIL_APP_PASSWORD environment variables first.");
    process.exit(1);
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD.replace(/\s/g, "") },
  });
  await transporter.verify();

  const results = { sent: [], failed: [] };
  for (let i = 0; i < emails.length; i++) {
    const to = emails[i];
    try {
      await transporter.sendMail({
        from: `"Abdalla Samir" <${GMAIL_USER}>`,
        to, // one recipient per email — nobody sees the other addresses
        subject: SUBJECT,
        text: BODY,
        attachments: [{ filename: path.basename(CV_PATH), path: CV_PATH }],
      });
      console.log(`[${i + 1}/${emails.length}] Sent  -> ${to}`);
      results.sent.push(to);
    } catch (err) {
      console.error(`[${i + 1}/${emails.length}] FAILED -> ${to}: ${err.message}`);
      results.failed.push(to);
    }
    if (i < emails.length - 1) await sleep(DELAY_MS);
  }

  const logLine = `${new Date().toISOString()} sent=${results.sent.join(",")} failed=${results.failed.join(",")}\n`;
  fs.appendFileSync(path.join(__dirname, "sent-log.txt"), logLine);
  console.log(`\nDone. Sent: ${results.sent.length}, Failed: ${results.failed.length}`);
  if (results.failed.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
