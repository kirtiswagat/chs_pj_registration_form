# Platinum Jubilee Registration — Run & Host Guide

A step-by-step guide for running the registration website on your computer and
hosting it on the internet **for free** (no hosting bills, no server to maintain).

---

## Contents

1. [How the application works](#1-how-the-application-works)
2. [What you need](#2-what-you-need)
3. [Step 1 — Set up the free backend (Google Sheet + Apps Script)](#3-step-1--set-up-the-free-backend-google-sheet--apps-script)
4. [Step 2 — Connect the website to the backend](#4-step-2--connect-the-website-to-the-backend)
5. [Step 3 — Run the website on your computer](#5-step-3--run-the-website-on-your-computer)
6. [Step 4 — Host the website on GitHub Pages](#6-step-4--host-the-website-on-github-pages)
7. [Step 5 — Go-live checklist](#7-step-5--go-live-checklist)
8. [Managing registrations](#8-managing-registrations)
9. [Making changes later](#9-making-changes-later)
10. [Optional: custom domain](#10-optional-custom-domain)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. How the application works

```
 Alumni's phone / laptop
          │
          ▼
 ┌──────────────────────────┐        ┌───────────────────────────┐
 │  Website (GitHub Pages)  │  ───►  │  Google Apps Script       │
 │  index.html   Register   │  POST  │  (apps-script/Code.gs)    │
 │  attendees.html Who's    │  ◄───  │                           │
 │  summary.html  Summary   │  GET   │   ├─► Google Sheet  (data)│
 └──────────────────────────┘        │   ├─► Google Drive (photos)│
                                     │   └─► Gmail (confirmation)│
                                     └───────────────────────────┘
```

| Part | Where it runs | Cost |
|---|---|---|
| Website pages | GitHub Pages | Free |
| Backend | Google Apps Script | Free |
| Registrations | Google Sheet | Free |
| Photos | Google Drive | Free (15 GB) |
| Confirmation emails | Gmail | Free (~100 emails/day) |

The website alone cannot save data. It needs the backend from **Step 1**, so do that first.

---

## 2. What you need

- A **Google account**. Strongly recommended: create a new one just for the event,
  e.g. `chs.platinumjubilee@gmail.com`, so that the data belongs to the event, not one person.
  Share the sheet with other organisers later.
- A **GitHub account** (free) — sign up at <https://github.com/signup>.
  Again, an event-specific account is best (the username becomes part of the website address).
- A computer with a modern browser (Chrome, Edge, Safari or Firefox).
- *Optional, for running locally:* Python 3 (pre-installed on macOS) or Node.js.

---

## 3. Step 1 — Set up the free backend (Google Sheet + Apps Script)

### 3.1 Create the Google Sheet

1. Sign in to the event Google account and open <https://sheets.google.com>.
2. Click **Blank spreadsheet**.
3. Rename it (top-left) to **CHS Platinum Jubilee Registrations**.

### 3.2 Add the backend script

1. In the sheet menu, click **Extensions → Apps Script**. A new tab opens with a code editor.
2. Rename the project (top-left "Untitled project") to **Platinum Jubilee Backend**.
3. In the editor, select everything in `Code.gs` and delete it.
4. Open the file [`apps-script/Code.gs`](apps-script/Code.gs) from this project, copy **all** of it,
   and paste it into the editor.
5. Check the `CONFIG` section at the top and adjust if required:

   ```js
   SCHOOL_NAME: 'Capital High School, Unit-III, Bhubaneswar',
   EVENT_TITLE: 'Platinum Jubilee Celebration',
   ID_PREFIX: 'CHS-PJ-',          // Registration IDs: CHS-PJ-0001, CHS-PJ-0002, ...
   FIRST_BATCH_YEAR: 1951,        // ← change to the school's first passing-out year
   ```

6. Press **Ctrl + S** (Windows) / **Cmd + S** (Mac) to save.

### 3.3 Run the one-time setup and grant permissions

1. In the toolbar, open the function dropdown (next to **Debug**) and choose **`setup`**.
2. Click **▶ Run**.
3. A dialog says **Authorization required** → click **Review permissions**.
4. Choose the event Google account.
5. Google shows **"Google hasn't verified this app"**. This is normal for your own scripts.
   Click **Advanced → Go to Platinum Jubilee Backend (unsafe)**.
6. Click **Allow**. The script asks for:
   - Google Sheets: to save registrations
   - Google Drive: to save photos
   - Send email as you: for confirmation emails
7. The **Execution log** at the bottom shows `Setup complete`.

Go back to the spreadsheet tab. You'll now see a **Registrations** tab with column headers,
and Google Drive has a new folder called **Platinum Jubilee - Alumni Photos**.

### 3.4 Deploy the backend as a Web App

1. In the Apps Script editor, click **Deploy → New deployment**.
2. Click the ⚙️ gear icon next to "Select type" and choose **Web app**.
3. Fill in:
   | Field | Value |
   |---|---|
   | Description | `v1` |
   | Execute as | **Me** (your event account) |
   | Who has access | **Anyone** ← important. *Not* "Anyone with Google account". |
4. Click **Deploy** (approve permissions again if asked).
5. Copy the **Web app URL**. It looks like:

   ```
   https://script.google.com/macros/s/AKfycbx...long-id.../exec
   ```

   > Use the URL ending in **`/exec`**, not `/dev`.

### 3.5 Test the backend

Paste this into a browser address bar (replace with your URL):

```
https://script.google.com/macros/s/AKfycbx.../exec?action=attendees
```

You should see:

```json
{"ok":true,"total":0,"batches":[],"summary":[]}
```

If you see that, the backend is working. ✅

---

## 4. Step 2 — Connect the website to the backend

Open [`config.js`](config.js) in any text editor (VS Code, Notepad, TextEdit) and paste your URL:

```js
APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbx.../exec',
```

Optional settings in the same file:

| Setting | Example | Purpose |
|---|---|---|
| `EVENT_DATE` | `'2027-01-26'` | Shows the event date on the home page |
| `EVENT_VENUE` | `'School Campus, Unit-III'` | Shows the venue on the home page |
| `TAGLINE` | `'75 glorious years — ...'` | Text below the school name |
| `FIRST_BATCH_YEAR` | `1951` | Earliest year in the batch dropdown |
| `SECTIONS` | `['A','B','C', ...]` | Section dropdown options |
| `REGISTRATION_OPEN` | `true` / `false` | Close the form when registrations end |

> **Keep in sync:** `FIRST_BATCH_YEAR`, `TSHIRT_SIZES`, `FOOD_OPTIONS` and `REGISTRATION_OPEN`
> also exist in `CONFIG` inside `Code.gs`. If you change them in one place, change them in the other too.

Save the file.

---

## 5. Step 3 — Run the website on your computer

Running locally lets you test everything before publishing. Real data is saved to
your Google Sheet, so delete test rows before going live (see §7).

Open a terminal in the project folder and use **one** of these options.

### Option A — Python (built into macOS)

```bash
cd /path/to/Golden_Jublee
python3 -m http.server 8000
```

### Option B — Node.js

```bash
cd /path/to/Golden_Jublee
npx serve -l 8000 .
```

### Option C — VS Code

Install the **Live Server** extension, right-click `index.html` → **Open with Live Server**.

Then open <http://localhost:8000> in your browser.

> Double-clicking `index.html` also opens it, but a local server (above) is more reliable.

### What to test

| Page | Test |
|---|---|
| **Register** (`index.html`) | Fill in all fields, add a photo, submit → you see a Registration ID like `CHS-PJ-0001` |
| Email | A confirmation email arrives (check Spam the first time) |
| Google Sheet | A new row appears in the **Registrations** tab; the photo is in Drive |
| Duplicate check | Submit again with the same WhatsApp number → you get an "already registered" error |
| **Who's Coming** (`attendees.html`) | Your test entry is listed under its batch |
| **Summary** (`summary.html`) | Batch count bars and totals appear |

> The Who's Coming and Summary pages are cached for up to **5 minutes**, so a new registration
> can take a few minutes to appear.

Stop the local server with **Ctrl + C**.

---

## 6. Step 4 — Host the website on GitHub Pages

Pick **one** method. Method A needs no technical tools.

### Method A — Upload through the GitHub website (easiest)

1. Sign in to <https://github.com> with the event account.
2. Click **+** (top-right) → **New repository**.
   - Repository name: `platinum-jubilee` (this becomes part of the URL)
   - Visibility: **Public** (GitHub Pages is free for public repos)
   - Click **Create repository**.
3. On the new repo page, click **uploading an existing file**.
4. Drag in **everything inside** the project folder (not the folder itself):

   ```
   index.html  attendees.html  summary.html
   app.js  attendees.js  summary.js  common.js  config.js
   styles.css  README.md  HOSTING_GUIDE.md
   assets/          (folder with school.jpg)
   apps-script/     (folder with Code.gs)
   ```

   > `index.html` must be at the **top level** of the repository, not inside a sub-folder.

5. Click **Commit changes**.
6. Go to **Settings → Pages** (left sidebar).
7. Under **Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: **main**, folder **/ (root)** → **Save**
8. Wait 1–2 minutes and refresh. The page shows:

   ```
   Your site is live at https://<your-username>.github.io/platinum-jubilee/
   ```

That's your public website. 🎉

### Method B — Using git from the terminal

```bash
cd /path/to/Golden_Jublee
git init
git add .
git commit -m "Platinum Jubilee registration site"
git branch -M main
git remote add origin https://github.com/<your-username>/platinum-jubilee.git
git push -u origin main
```

Then do steps 6–8 of Method A to turn on Pages.

> **Is it safe to make the repo public?** Yes. The code holds no passwords or personal data.
> The Apps Script URL in `config.js` is meant to be public. All registrations live in your
> private Google Sheet, and the public pages only show names, nick names, batch and section
> for people who opted in.

---

## 7. Step 5 — Go-live checklist

- [ ] `FIRST_BATCH_YEAR` is correct in both `config.js` and `Code.gs`
- [ ] `EVENT_DATE` / `EVENT_VENUE` filled in `config.js` (optional)
- [ ] Test registration works on the **live** GitHub Pages URL, including on a mobile phone
- [ ] Confirmation email received
- [ ] **Delete test rows** from the Registrations sheet and test photos from Drive
- [ ] **Reset the ID counter** so real IDs start at `CHS-PJ-0001`:
      Apps Script editor → ⚙️ **Project Settings** → **Script Properties** → delete `LAST_SEQ`
- [ ] Share the sheet with other organisers as **Viewer** (or Editor if they'll correct data):
      Sheet → **Share**
- [ ] Share the website link in WhatsApp / Facebook alumni groups

---

## 8. Managing registrations

| Task | How |
|---|---|
| View all registrations | Open the Google Sheet → **Registrations** tab |
| Count T-shirts / food per batch | Select data → **Insert → Pivot table** (Rows: T-Shirt Size or Batch; Values: COUNTA of Registration ID) |
| Download Excel | **File → Download → Microsoft Excel (.xlsx)** |
| View a photo | Click the link in the **Photo URL** column |
| Correct someone's details | Edit the cell in the sheet |
| Remove a registration | Delete the row (public pages update within 5 minutes) |
| Hide someone from the public list | Change **Show in Public List** to `No` |
| See if the email was sent | **Email Sent** column (`No` means the daily email limit was reached or the address bounced) |
| Close registrations | Set `REGISTRATION_OPEN: false` in **both** `config.js` and `Code.gs` (see §9) |

---

## 9. Making changes later

### Website changes (`*.html`, `*.js`, `*.css`, `config.js`, `assets/`)

- **Method A:** on GitHub, open the file → ✏️ **Edit** → make changes → **Commit changes**.
  To replace an image, use **Add file → Upload files** with the same file name.
- **Method B:** edit locally, then:

  ```bash
  git add .
  git commit -m "Update event date"
  git push
  ```

The live site updates in 1–2 minutes. Press **Ctrl + Shift + R** / **Cmd + Shift + R** to bypass the browser cache.

### Backend changes (`Code.gs`)

1. Edit the code in the Apps Script editor and **Save**.
2. Click **Deploy → Manage deployments**.
3. Click ✏️ **Edit** on the existing deployment.
4. Version: **New version** → **Deploy**.

> Don't create a *New deployment*. That gives you a **different URL**, and you'd have to update `config.js`.
> Editing the existing deployment keeps the same URL.

---

## 10. Optional: custom domain

The free address `https://<username>.github.io/platinum-jubilee/` works fine.
If you'd like something like `chsplatinumjubilee.in` (about ₹500–900/year from any domain registrar):

1. Buy the domain.
2. GitHub repo → **Settings → Pages → Custom domain** → enter the domain → **Save**.
3. At the registrar, add DNS records as shown in
   [GitHub's custom domain guide](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site).
4. After DNS updates (up to 24 h), tick **Enforce HTTPS**.

This is the only part that costs money, and it's optional.

---

## 11. Troubleshooting

| Problem | Cause & fix |
|---|---|
| Yellow banner: *"backend is not configured"* | `APPS_SCRIPT_URL` in `config.js` is empty. Paste the Web App URL (§4). |
| *"Could not reach the server"* on submit | • URL is wrong or ends in `/dev`. Use the `/exec` URL.<br>• Deployment access isn't **Anyone**. Fix it via **Manage deployments → Edit**.<br>• No internet connection. |
| Opening the `/exec?action=attendees` URL asks you to sign in | Access is set to "Only myself" or "Anyone with Google account". Change it to **Anyone**. |
| *"Something went wrong"* | Open Apps Script → **Executions** (left sidebar) to see the error. Often `setup` was never run or permissions were revoked. Run `setup` again. |
| Code changes have no effect | You saved but didn't redeploy. See §9: **Manage deployments → Edit → New version**. |
| Confirmation emails missing | Check Spam. Gmail accounts can send ~100 emails/day. Check the **Email Sent** column. |
| New registration not on Who's Coming / Summary | Pages are cached for 5 minutes. Also check the person ticked "Show my name…" (Summary counts everyone). |
| GitHub Pages shows 404 | Wait 2 minutes. Check that `index.html` is at the repo root and Pages is set to **main / (root)**. |
| Site shows old content | Hard refresh (**Ctrl/Cmd + Shift + R**) or wait a couple of minutes. |
| Batch year missing from dropdown | Lower `FIRST_BATCH_YEAR` in both `config.js` and `Code.gs`. |
| "This WhatsApp number is already registered" for a family member | Each WhatsApp number can register once. Use a different number, or add them in the sheet manually. |

---

**Free-tier limits** (well above what a school alumni event needs):
~100 emails/day · ~30 simultaneous submissions · 15 GB Drive storage · unlimited website visitors.
