// Google Apps Script web app: sends ONE email per request from the Gmail account that deploys it.
// Setup: see README.md. Set Script Property TOKEN to a long random secret.
function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    var token = PropertiesService.getScriptProperties().getProperty('TOKEN');
    if (!token || d.token !== token) return out({ ok: false, error: 'Bad token' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.to)) return out({ ok: false, error: 'Invalid email' });
    var opts = { name: 'Abdalla Samir' };
    if (d.cv) {
      var files = DriveApp.getFilesByName(d.cv);
      if (!files.hasNext()) return out({ ok: false, error: 'CV not found in Drive: ' + d.cv });
      opts.attachments = [files.next().getBlob()];
    }
    GmailApp.sendEmail(d.to, d.subject, d.body, opts);
    return out({ ok: true });
  } catch (err) { return out({ ok: false, error: String(err) }); }
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
