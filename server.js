// Local web UI for sending job-application emails, one separate mail per recipient.
// Run: node server.js   then open http://localhost:3000
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const nodemailer = require("nodemailer");

const PORT = Number(process.env.PORT || 3000);
const LOG = path.join(__dirname, "sent-log.txt");
const ENV_FILE = path.join(__dirname, ".env");
const DEFAULT_CV = path.join(os.homedir(), "Downloads", "Abdalla_Samir_Mobile_Frontend_Developer_CV.pdf");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// load .env (GMAIL_USER, GMAIL_APP_PASSWORD)
if (fs.existsSync(ENV_FILE)) {
  for (const line of fs.readFileSync(ENV_FILE, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
const cfg = {
  user: process.env.GMAIL_USER || "abdallahsamirhussain@gmail.com",
  pass: process.env.GMAIL_APP_PASSWORD || "",
};

function alreadySent() {
  const set = new Set();
  if (!fs.existsSync(LOG)) return [];
  for (const line of fs.readFileSync(LOG, "utf8").split("\n")) {
    const m = line.match(/sent=([^ ]*)/);
    if (m) m[1].split(",").filter(Boolean).forEach((e) => set.add(e.toLowerCase()));
  }
  return [...set];
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let d = "";
    req.on("data", (c) => { d += c; if (d.length > 5e6) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(d || "{}")); } catch (e) { reject(e); } });
  });
}
const json = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(fs.readFileSync(path.join(__dirname, "public", "index.html")));
    }
    if (req.method === "GET" && req.url === "/api/config") {
      return json(res, 200, { user: cfg.user, hasPassword: !!cfg.pass, defaultCv: DEFAULT_CV, sent: alreadySent() });
    }
    if (req.method === "POST" && req.url === "/api/password") {
      const { password, save } = await readBody(req);
      cfg.pass = String(password || "").replace(/\s/g, "");
      if (save) fs.writeFileSync(ENV_FILE, `GMAIL_USER=${cfg.user}\nGMAIL_APP_PASSWORD=${cfg.pass}\n`, { mode: 0o600 });
      return json(res, 200, { ok: true });
    }
    if (req.method === "POST" && req.url === "/api/send") {
      const { emails = [], subject = "", body = "", cvPath = "", delaySec = 5, attach = true } = await readBody(req);
      if (!subject.trim() || !body.trim()) return json(res, 400, { error: "Subject and body are required." });
      if (!cfg.pass) return json(res, 400, { error: "Gmail App Password not set." });
      const list = [...new Map(emails.map((e) => [e.trim().toLowerCase(), e.trim()])).values()].filter((e) => EMAIL_RE.test(e));
      if (!list.length) return json(res, 400, { error: "No valid emails." });
      const cv = cvPath.trim() || DEFAULT_CV;
      if (attach && !fs.existsSync(cv)) return json(res, 400, { error: `CV not found: ${cv}` });

      const transporter = nodemailer.createTransport({ service: "gmail", auth: { user: cfg.user, pass: cfg.pass } });
      try { await transporter.verify(); } catch (e) { return json(res, 400, { error: "Gmail login failed: " + e.message }); }

      res.writeHead(200, { "Content-Type": "application/x-ndjson", "Cache-Control": "no-cache" });
      const emit = (o) => res.write(JSON.stringify(o) + "\n");
      let aborted = false;
      res.on("close", () => { aborted = true; });
      const sent = [], failed = [];
      for (let i = 0; i < list.length && !aborted; i++) {
        const to = list[i];
        try {
          await transporter.sendMail({
            from: `"Abdalla Samir" <${cfg.user}>`,
            to, // one recipient per mail
            subject, text: body,
            attachments: attach ? [{ filename: path.basename(cv), path: cv }] : [],
          });
          sent.push(to); emit({ to, ok: true, i: i + 1, total: list.length });
        } catch (e) {
          failed.push(to); emit({ to, ok: false, error: e.message, i: i + 1, total: list.length });
        }
        if (i < list.length - 1) await sleep(Math.max(0, delaySec) * 1000);
      }
      fs.appendFileSync(LOG, `${new Date().toISOString()} sent=${sent.join(",")} failed=${failed.join(",")}\n`);
      emit({ done: true, sent: sent.length, failed: failed.length });
      return res.end();
    }
    res.writeHead(404); res.end("Not found");
  } catch (e) {
    if (!res.headersSent) json(res, 500, { error: e.message }); else res.end();
  }
});
server.listen(PORT, "127.0.0.1", () => console.log(`Job mailer running: http://localhost:${PORT}`));
