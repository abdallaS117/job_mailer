// Job Mailer — multi-user Google Apps Script web app.
// Deployed with "Execute as: User accessing the web app", so every person who opens
// the link signs in with their own Google account and mails go out from THEIR Gmail.
// Nothing is shared between users: templates and the "already sent" list live in
// each user's own UserProperties.

var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Job Mailer')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// Called once when the page loads.
function getState() {
  var p = PropertiesService.getUserProperties();
  return {
    email: Session.getActiveUser().getEmail(),
    quota: MailApp.getRemainingDailyQuota(),
    name: p.getProperty('name') || '',
    subject: p.getProperty('subject') || '',
    body: p.getProperty('body') || '',
    sent: JSON.parse(p.getProperty('sent') || '[]')
  };
}

function saveTemplate(t) {
  PropertiesService.getUserProperties().setProperties({
    name: String(t.name || '').slice(0, 100),
    subject: String(t.subject || '').slice(0, 500),
    body: String(t.body || '').slice(0, 8000)
  });
  return true;
}

// Sends ONE mail to ONE recipient. The page calls this once per address.
// cv = { name, mimeType, base64 } or null
function sendOne(to, subject, body, name, cv) {
  to = String(to || '').trim();
  if (!EMAIL_RE.test(to)) throw new Error('Invalid email: ' + to);
  if (!subject || !body) throw new Error('Subject and body are required');
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Daily Gmail sending limit reached — try again tomorrow');

  var opts = {};
  if (name) opts.name = name;
  if (cv && cv.base64) {
    opts.attachments = [Utilities.newBlob(Utilities.base64Decode(cv.base64), cv.mimeType || 'application/pdf', cv.name || 'CV.pdf')];
  }
  MailApp.sendEmail(to, subject, body, opts);

  var p = PropertiesService.getUserProperties();
  var sent = JSON.parse(p.getProperty('sent') || '[]');
  var key = to.toLowerCase();
  if (sent.indexOf(key) < 0) {
    sent.push(key);
    if (sent.length > 1500) sent = sent.slice(-1500); // stay under property size limits
    p.setProperty('sent', JSON.stringify(sent));
  }
  return { quota: MailApp.getRemainingDailyQuota() };
}

function clearSent() {
  PropertiesService.getUserProperties().deleteProperty('sent');
  return true;
}
