# Job Mailer

Send a job application (with CV attached) to many addresses — one separate email per recipient.

## Hosted, multi-user version (for friends)
Lives in `apps-script/`. It runs on Google Apps Script with **Execute as: User accessing the web app**,
so everyone who opens the link signs in with their own Google account and sends from **their own Gmail**.
Each user's template and sent-history are stored in their own account; nothing is shared.

Deploy once:
1. Go to https://script.google.com → **New project**, name it "Job Mailer".
2. Replace `Code.gs` with `apps-script/Code.gs`.
3. **+ → HTML**, name it `Index`, paste `apps-script/Index.html`.
4. Project Settings → tick **Show "appsscript.json" manifest file**, then replace it with `apps-script/appsscript.json`.
5. **Deploy → New deployment → Web app**:
   - Execute as: **User accessing the web app**
   - Who has access: **Anyone with a Google account**
6. Copy the `/exec` URL. Share it directly, or put it in `APP_URL` in `docs/index.html` so
   https://abdallas117.github.io/job_mailer/ links to it.

To update later: edit the files, then **Deploy → Manage deployments → Edit → Version: New version** (the URL stays the same).

Limits: ~100 recipients/day per Gmail account; unverified Google apps are capped at 100 users.

## Local version (just you)
`npm start` → http://localhost:3000 (uses a Gmail App Password via nodemailer).
