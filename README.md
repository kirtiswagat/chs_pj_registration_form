# Capital High School, Unit-III, Bhubaneswar — Platinum Jubilee Registration

A free, zero-maintenance alumni registration website.

> 📘 **New here?** Follow the detailed step-by-step [HOSTING_GUIDE.md](HOSTING_GUIDE.md) to run, test and host the site.

| Part | Service | Cost |
|---|---|---|
| Website (`index.html`, `attendees.html`, `summary.html`) | GitHub Pages | Free |
| Backend (`apps-script/Code.gs`) | Google Apps Script | Free |
| Database | Google Sheet | Free |
| Photos | Google Drive | Free (15 GB) |
| Confirmation emails | Gmail (via Apps Script) | Free (~100/day on a Gmail account) |

## Project layout

```
index.html        Registration form
attendees.html    Public "Who's Coming" list (grouped by batch)
summary.html      Batch-wise registration counts (bar chart, sortable)
config.js         ← The only frontend file you need to edit
styles.css, app.js, attendees.js, common.js
assets/school.jpg Header background photo
apps-script/Code.gs  Backend — paste into Google Apps Script
```

## One-time setup (about 15 minutes)

> Tip: create a dedicated Google account and GitHub account for the event
> (e.g. `chs.platinumjubilee@gmail.com`) so the data isn't tied to one person.

### 1. Create the backend (Google Sheet + Apps Script)

1. Go to <https://sheets.google.com> and create a blank spreadsheet, e.g. **"CHS Platinum Jubilee Registrations"**.
2. In the sheet, open **Extensions → Apps Script**.
3. Delete the sample code and paste the full contents of [`apps-script/Code.gs`](apps-script/Code.gs). Click **Save**.
4. In the function dropdown at the top, select **`setup`** and click **Run**.
   Approve the permission prompts (Google will show "unverified app" — click
   **Advanced → Go to project (unsafe)**; it's your own script).
   This creates the `Registrations` tab and a Drive folder for photos.
5. Click **Deploy → New deployment** → gear icon → **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Click **Deploy** and copy the **Web app URL** (ends with `/exec`).

### 2. Configure the website

Open [`config.js`](config.js) and paste the URL:

```js
APPS_SCRIPT_URL: 'https://script.google.com/macros/s/XXXX/exec',
```

You can also set `EVENT_DATE` (e.g. `'2027-01-26'`) and `EVENT_VENUE` to show them on the home page.

### 3. Publish on GitHub Pages

1. Create a free account at <https://github.com> and a new **public** repository, e.g. `chs-platinum-jubilee`.
2. Upload all files in this folder (drag-and-drop on **Add file → Upload files** works).
3. Go to **Settings → Pages**, set **Source: Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
4. After a minute the site is live at `https://<username>.github.io/chs-platinum-jubilee/`.

Share that link on WhatsApp groups. 🎉

## Day-to-day use

- **See registrations:** open the Google Sheet. Use filters, or *File → Download → Excel* for reports (T-shirt counts, food counts per batch, etc.).
- **Photos:** in the Drive folder "Platinum Jubilee - Alumni Photos"; each row has a link.
- **Edit or remove a registration:** edit or delete the row in the sheet. The public list updates within 5 minutes.
- **Close registrations:** set `REGISTRATION_OPEN: false` in both `config.js` and `Code.gs` (redeploy, see below).

## Changing settings

Batch years, sections, T-shirt sizes and food options appear in **both**
`config.js` (form dropdowns) and `CONFIG` in `Code.gs` (server-side validation) — keep them in sync.
`FIRST_BATCH_YEAR` is set to 1951; change it to the school's actual first passing-out year.

After editing `Code.gs`, publish the change via **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**
(this keeps the same URL).

## Built-in protections

- Duplicate check by WhatsApp number (each number can register once).
- Unique sequential Registration IDs (`CHS-PJ-0001`, …), safe under simultaneous submissions.
- Server-side validation of every field; spam honeypot; spreadsheet formula-injection protection.
- Photos are resized in the browser (max 800px) before upload, and stored privately in Drive.
- Only name, nick name, batch and section are shown publicly — and only if the person opts in.
  Phone, email and address are never exposed.

## Free-tier limits

| Limit | Value | Impact |
|---|---|---|
| Emails per day (Gmail account) | ~100 | Registrations beyond this still succeed; the sheet's "Email Sent" column shows "No" |
| Simultaneous executions | ~30 | Fine for alumni-event traffic |
| Drive storage | 15 GB | ~100,000 resized photos |
