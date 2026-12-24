# Google Sheets Automatic Synchronization Setup

This setup guarantees **zero secrets in frontend code**, **idempotent row syncing** (no duplicates on retry), **strict validation**, and **zero lost registrations** if Google Sheets is temporarily unreachable.

## Architecture

```
Participant Form
   → Atomic Firestore Transaction (registrations/{SKT27-XXXXXX} + publicPasses/{SKT27-XXXXXX})
   → Digital QR Pass + Vector PDF Download
   → Vercel Serverless API (/api/sheets-sync) [verifies pass exists in Firestore]
   → Google Sheets API v4 (Service Account)  OR  Secret-Verified Apps Script Web App
   → Google Sheet (Columns A–J, idempotent upsert by Registration ID)
```

## Required Sheet Columns (A–J)

| Column | Header |
|---|---|
| A | Registration ID |
| B | Full Name |
| C | Roll Number |
| D | Department |
| E | Academic Year |
| F | Phone Number |
| G | Email Address |
| H | Event |
| I | Registration Date |
| J | Verification Status |

*(Header row is auto-created on first sync if the sheet tab is empty.)*

---

## Option A (Recommended): Direct Google Sheets API v4 via Service Account

Works directly on Vercel with zero Firebase Blaze plan required.

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select your project (you can reuse the Firebase project).
2. Go to **APIs & Services → Library** and enable **Google Sheets API**.
3. Go to **APIs & Services → Credentials → Create Credentials → Service account**.
4. Open the created Service Account → **Keys → Add Key → Create new key → JSON** and download it.
5. Open your Google Sheet → click **Share** → add the service account email (`...@...iam.gserviceaccount.com`) as **Editor**.
6. Copy the **Spreadsheet ID** from the sheet URL:
   `https://docs.google.com/spreadsheets/d/<GOOGLE_SHEET_ID>/edit`
7. Add these environment variables in **Vercel → Project Settings → Environment Variables** (Production & Preview), then **redeploy**:

| Variable | Value |
|---|---|
| `GOOGLE_SHEET_ID` | Spreadsheet ID from the URL |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | `client_email` from service account JSON |
| `GOOGLE_PRIVATE_KEY` | `private_key` from service account JSON (`\n` escapes supported) |
| `GOOGLE_SHEET_NAME` | Sheet tab name (default: `Registrations`) |
| `FIREBASE_PROJECT_ID` | Your Firebase project ID (matches `VITE_FIREBASE_PROJECT_ID`) |

*(Optional)* If you also want the server to read/update `sheetsSyncStatus` in Firestore automatically for public participant registrations, grant the service account the **Cloud Datastore User** IAM role (or set `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`). Otherwise, admins can still sync/update status directly from **Admin → Sheets Sync**.

---

## Option B: Google Apps Script Web App Webhook

Also works directly on Vercel with zero Firebase Blaze plan required.

1. Create a Google Sheet named `Sankranti Fest 2027 Registrations`.
2. Go to **Extensions → Apps Script**, paste [`google-sheets/Code.gs`](Code.gs), and save.
3. Open **Project Settings → Script Properties** and add:
   - `SYNC_SECRET` = a strong random token (e.g. `openssl rand -hex 24`)
   - `SHEET_NAME` = `Registrations`
4. Click **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone** *(requests are authenticated strictly by `SYNC_SECRET`)*
5. Add these environment variables in **Vercel → Project Settings → Environment Variables**, then **redeploy**:

| Variable | Value |
|---|---|
| `GOOGLE_SHEETS_WEBHOOK_URL` | Deployed Web App URL ending in `/exec` |
| `GOOGLE_SHEETS_SYNC_SECRET` | Exact same value as `SYNC_SECRET` in Apps Script |
| `GOOGLE_SHEET_NAME` | Sheet tab name (default: `Registrations`) |
| `FIREBASE_PROJECT_ID` | Your Firebase project ID (matches `VITE_FIREBASE_PROJECT_ID`) |

---

## Admin Console Verification

1. Paste the spreadsheet URL into **Admin Console → Festival Settings → Google Sheets Report URL**.
2. Open **Admin Console → Sheets Sync** and click **Test Connection**.
3. Confirm status shows **Connected** with the right mode and sheet tab name.
4. Click **Manual Sync All** to push any existing pending/failed records without duplicates.
5. Register a new test participant on the live Vercel site and confirm:
   - Record appears in Firestore.
   - Row appears automatically in Google Sheets (Columns A–J).
   - **Last Successful Sync** updates only after Google Sheets confirms the write.
