/**
 * Platinum Jubilee Registration - Google Apps Script backend.
 * Paste this into Extensions > Apps Script of the Google Sheet that should
 * store registrations. See README.md for deployment steps.
 */

const CONFIG = {
  SCHOOL_NAME: 'Capital High School, Unit-III, Bhubaneswar',
  EVENT_TITLE: 'Platinum Jubilee Celebration',
  ID_PREFIX: 'CHS-PJ-',
  SHEET_NAME: 'Registrations',
  PHOTO_FOLDER_NAME: 'Platinum Jubilee - Alumni Photos',
  MAX_PHOTO_BYTES: 3 * 1024 * 1024,
  // Keep these in sync with config.js
  FIRST_BATCH_YEAR: 1951,
  TSHIRT_SIZES: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
  FOOD_OPTIONS: ['Veg', 'Non-Veg'],
  REGISTRATION_OPEN: true,
  ATTENDEE_CACHE_SECONDS: 300,
};

const HEADERS = [
  'Registration ID', 'Timestamp', 'Full Name', 'Nick Name', 'Batch (Passing Year)', 'Section',
  'WhatsApp Number', 'Email', 'Present Address', 'Food Preference', 'T-Shirt Size',
  'Photo URL', 'Show in Public List', 'Email Sent',
];
const COL = HEADERS.reduce((acc, h, i) => { acc[h] = i; return acc; }, {});
const CACHE_KEY = 'attendees_v2';

/** Run once manually from the editor to create the sheet/folder and grant permissions. */
function setup() {
  getSheet_();
  getPhotoFolder_();
  MailApp.getRemainingDailyQuota();
  Logger.log('Setup complete. Now deploy as a Web App.');
}

function doPost(e) {
  try {
    if (!CONFIG.REGISTRATION_OPEN) throw userError_('Registrations are closed.');

    let data;
    try {
      data = JSON.parse(e.postData.contents);
    } catch (err) {
      throw userError_('Invalid request.');
    }

    // Honeypot filled => bot. Pretend success without storing anything.
    if (data.website) return json_({ ok: true, registrationId: CONFIG.ID_PREFIX + '0000', emailSent: false });

    const reg = validate_(data);
    const sheet = getSheet_();

    const existing = findByPhone_(sheet, reg.whatsapp);
    if (existing) throw duplicateError_(existing);

    const photoUrl = reg.photo ? savePhoto_(reg) : '';

    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    let registrationId;
    let row;
    try {
      // Re-check under the lock so two quick submissions can't both get through.
      const dup = findByPhone_(sheet, reg.whatsapp);
      if (dup) throw duplicateError_(dup);

      registrationId = nextId_();
      sheet.appendRow([
        registrationId, new Date(), reg.fullName, reg.nickName, reg.batchYear, reg.section,
        reg.whatsapp, reg.email, reg.address, reg.food, reg.tshirtSize, photoUrl,
        reg.showPublic ? 'Yes' : 'No', '',
      ].map(safeCell_));
      row = sheet.getLastRow();
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }

    CacheService.getScriptCache().remove(CACHE_KEY);

    const emailSent = sendConfirmation_(reg, registrationId);
    sheet.getRange(row, COL['Email Sent'] + 1).setValue(emailSent ? 'Yes' : 'No');

    return json_({ ok: true, registrationId: registrationId, emailSent: emailSent });
  } catch (err) {
    if (!err.isUserError) console.error(err);
    return json_({ ok: false, error: err.isUserError ? err.message : 'Something went wrong. Please try again.' });
  }
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'attendees';
    if (action !== 'attendees') throw userError_('Unknown action.');

    const cache = CacheService.getScriptCache();
    const cached = cache.get(CACHE_KEY);
    if (cached) return ContentService.createTextOutput(cached).setMimeType(ContentService.MimeType.JSON);

    const payload = JSON.stringify(buildAttendees_());
    try { cache.put(CACHE_KEY, payload, CONFIG.ATTENDEE_CACHE_SECONDS); } catch (ignore) { /* value > 100KB */ }
    return ContentService.createTextOutput(payload).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    if (!err.isUserError) console.error(err);
    return json_({ ok: false, error: err.isUserError ? err.message : 'Could not load attendees.' });
  }
}

function buildAttendees_() {
  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();
  const rows = lastRow > 1
    ? sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getDisplayValues().filter((r) => r[COL['Registration ID']])
    : [];

  const byYear = {};
  const countByYear = {};
  rows.forEach((r) => {
    const year = r[COL['Batch (Passing Year)']];
    // Counts include everyone; names only for those who opted in.
    countByYear[year] = (countByYear[year] || 0) + 1;
    if (r[COL['Show in Public List']] !== 'Yes') return;
    (byYear[year] = byYear[year] || []).push({
      name: r[COL['Full Name']],
      nickName: r[COL['Nick Name']],
      section: r[COL['Section']],
    });
  });

  const batches = Object.keys(byYear)
    .sort((a, b) => Number(a) - Number(b))
    .map((year) => ({
      year: year,
      people: byYear[year].sort((a, b) => a.name.localeCompare(b.name)),
    }));

  const summary = Object.keys(countByYear)
    .sort((a, b) => Number(a) - Number(b))
    .map((year) => ({ year: year, count: countByYear[year] }));

  return { ok: true, total: rows.length, batches: batches, summary: summary };
}

function validate_(d) {
  const str = (v, max) => String(v == null ? '' : v).trim().replace(/\s+/g, ' ').slice(0, max);

  const fullName = str(d.fullName, 100);
  if (fullName.length < 2) throw userError_('Please enter your full name.');

  const nickName = str(d.nickName, 50);

  const batchYear = Number(d.batchYear);
  const thisYear = new Date().getFullYear();
  if (!Number.isInteger(batchYear) || batchYear < CONFIG.FIRST_BATCH_YEAR || batchYear > thisYear) {
    throw userError_('Please select a valid batch year.');
  }

  const section = str(d.section, 15);
  if (!section) throw userError_('Please select your section.');

  const whatsapp = normalizePhone_(d.whatsapp);
  if (!whatsapp) throw userError_('Please enter a valid WhatsApp number.');

  const email = str(d.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw userError_('Please enter a valid email address.');

  const address = String(d.address == null ? '' : d.address).trim().slice(0, 500);
  if (address.length < 5) throw userError_('Please enter your present address.');

  const food = str(d.food, 20);
  if (CONFIG.FOOD_OPTIONS.indexOf(food) === -1) throw userError_('Please choose a food preference.');

  const tshirtSize = str(d.tshirtSize, 10);
  if (CONFIG.TSHIRT_SIZES.indexOf(tshirtSize) === -1) throw userError_('Please choose a T-shirt size.');

  let photo = null;
  if (d.photo && d.photo.data) {
    if (!/^image\/(jpeg|png|webp)$/.test(d.photo.mimeType)) throw userError_('Photo must be a JPG, PNG or WEBP image.');
    let bytes;
    try {
      bytes = Utilities.base64Decode(d.photo.data);
    } catch (err) {
      throw userError_('Photo could not be read. Please try another image.');
    }
    if (bytes.length > CONFIG.MAX_PHOTO_BYTES) throw userError_('Photo is too large.');
    photo = { bytes: bytes, mimeType: d.photo.mimeType };
  }

  return {
    fullName, nickName, batchYear, section, whatsapp, email, address, food, tshirtSize,
    photo, showPublic: d.showPublic !== false,
  };
}

/** Returns +<countrycode><number>, assuming India (+91) for bare 10-digit numbers. */
function normalizePhone_(raw) {
  const s = String(raw == null ? '' : raw).trim();
  let digits = s.replace(/\D/g, '');
  if (digits.length === 11 && digits.charAt(0) === '0') digits = digits.slice(1);
  if (digits.length === 10) return '+91' + digits;
  if (digits.length === 12 && digits.indexOf('91') === 0) return '+' + digits;
  if (s.charAt(0) === '+' && digits.length >= 11 && digits.length <= 15) return '+' + digits;
  return null;
}

function findByPhone_(sheet, phone) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  const ids = sheet.getRange(2, COL['Registration ID'] + 1, lastRow - 1, 1).getDisplayValues();
  const phones = sheet.getRange(2, COL['WhatsApp Number'] + 1, lastRow - 1, 1).getDisplayValues();
  for (let i = 0; i < phones.length; i++) {
    if (phones[i][0].replace(/^'/, '') === phone) return ids[i][0];
  }
  return null;
}

function nextId_() {
  const props = PropertiesService.getScriptProperties();
  const next = Number(props.getProperty('LAST_SEQ') || 0) + 1;
  props.setProperty('LAST_SEQ', String(next));
  return CONFIG.ID_PREFIX + String(next).padStart(4, '0');
}

function savePhoto_(reg) {
  const ext = { 'image/png': 'png', 'image/webp': 'webp' }[reg.photo.mimeType] || 'jpg';
  const name = reg.batchYear + ' - ' + reg.fullName.replace(/[\\/:*?"<>|]/g, '') + ' - ' + reg.whatsapp + '.' + ext;
  const blob = Utilities.newBlob(reg.photo.bytes, reg.photo.mimeType, name);
  return getPhotoFolder_().createFile(blob).getUrl();
}

function sendConfirmation_(reg, registrationId) {
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return false;
    const rows = [
      ['Registration ID', registrationId],
      ['Name', reg.fullName],
      ['Nick Name', reg.nickName || '-'],
      ['Batch', reg.batchYear + ' (Section ' + reg.section + ')'],
      ['WhatsApp', reg.whatsapp],
      ['Food Preference', reg.food],
      ['T-Shirt Size', reg.tshirtSize],
    ].map((r) => '<tr><td style="padding:6px 12px;color:#555">' + escapeHtml_(r[0]) +
      '</td><td style="padding:6px 12px"><b>' + escapeHtml_(r[1]) + '</b></td></tr>').join('');

    MailApp.sendEmail({
      to: reg.email,
      subject: CONFIG.EVENT_TITLE + ' - Registration Confirmed (' + registrationId + ')',
      name: CONFIG.SCHOOL_NAME + ' Platinum Jubilee',
      htmlBody:
        '<div style="font-family:Arial,sans-serif;max-width:560px">' +
        '<h2 style="color:#14213d">Welcome back, ' + escapeHtml_(reg.nickName || reg.fullName) + '!</h2>' +
        '<p>Thank you for registering for the <b>' + escapeHtml_(CONFIG.EVENT_TITLE) + '</b> of <b>' +
        escapeHtml_(CONFIG.SCHOOL_NAME) + '</b>.</p>' +
        '<table style="border-collapse:collapse;background:#f4f5f7">' + rows + '</table>' +
        '<p>Please keep your Registration ID handy for the event.</p>' +
        '<p style="color:#888;font-size:12px">This is an automated email.</p></div>',
    });
    return true;
  } catch (err) {
    console.error('Email failed: ' + err);
    return false;
  }
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#e5e7eb');
    sheet.getRange(1, COL['WhatsApp Number'] + 1, sheet.getMaxRows(), 1).setNumberFormat('@');
  }
  return sheet;
}

function getPhotoFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PHOTO_FOLDER_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (ignore) { /* folder deleted; recreate */ }
  }
  const folder = DriveApp.createFolder(CONFIG.PHOTO_FOLDER_NAME);
  props.setProperty('PHOTO_FOLDER_ID', folder.getId());
  return folder;
}

/** Prevents spreadsheet formula injection from user input. */
function safeCell_(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function escapeHtml_(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function duplicateError_(id) {
  return userError_('This WhatsApp number is already registered (ID: ' + id + '). ' +
    'Please contact the organisers if you need to update your details.');
}

function userError_(msg) {
  const err = new Error(msg);
  err.isUserError = true;
  return err;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
