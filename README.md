# Job Mailer

Local version: `npm start` → http://localhost:3000 (uses Gmail App Password via nodemailer).

## Hosted version (GitHub Pages, `docs/`)
GitHub Pages is static, so mail is sent by a tiny Google Apps Script running as your Gmail:
1. Upload your CV PDF to Google Drive (keep the file name).
2. https://script.google.com → New project → paste `apps-script/Code.gs`.
3. Project Settings → Script Properties → add `TOKEN` = a long random secret.
4. Deploy → New deployment → Web app → Execute as **Me**, access **Anyone** → authorize → copy the `/exec` URL.
5. Open the Pages site, paste the URL + token (stored only in your browser).
