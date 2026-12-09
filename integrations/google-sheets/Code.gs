/**
 * DEEP Elevate 2026 — RSVP → Google Sheets
 *
 * Paste this into Extensions → Apps Script of the Google Sheet that should
 * receive RSVPs, set SECRET below, then Deploy → New deployment → Web app
 * (Execute as: Me, Who has access: Anyone). Put the web app URL and the same
 * secret into Vercel as GOOGLE_SHEETS_WEBHOOK_URL and GOOGLE_SHEETS_WEBHOOK_SECRET.
 */

// Must match GOOGLE_SHEETS_WEBHOOK_SECRET in Vercel. Use a long random string.
const SECRET = 'PASTE-THE-SAME-SECRET-HERE';
const SHEET_NAME = 'RSVPs';
const HEADERS = ['Submitted (IST)', 'Name', 'Email', 'Phone', 'Guests'];

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: 'bad_json' });
  }
  if (!data || data.secret !== SECRET) return reply({ ok: false, error: 'unauthorised' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getSheet();
    sheet.appendRow([
      safe(data.submittedAt),
      safe(data.fullName),
      safe(data.email),
      // Leading apostrophe keeps "+91..." as text instead of a number.
      "'" + String(data.phone || ''),
      Number(data.guestCount) || 0,
    ]);
    return reply({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    // Running totals beside the list.
    sheet.getRange('G1').setValue('RSVPs').setFontWeight('bold');
    sheet.getRange('H1').setFormula('=COUNTA(B2:B)');
    sheet.getRange('G2').setValue('Total guests').setFontWeight('bold');
    sheet.getRange('H2').setFormula('=SUM(E2:E)');
  }
  return sheet;
}

// Stops guest-entered text starting with = + - @ being run as a formula.
function safe(value) {
  const text = String(value == null ? '' : value);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Run once from the editor to create the header row and check permissions.
function setup() {
  getSheet();
}
