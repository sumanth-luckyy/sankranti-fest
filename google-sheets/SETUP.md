# Google Sheets Automatic Synchronization Setup

This setup guarantees **zero secrets in frontend code**, **idempotent row syncing** (no duplicates on retry), and **zero lost registrations** if Google Sheets is temporarily unreachable.

## Architecture

```
Participant Form
   → Atomic Firestore Transaction (registrations/{SKT27-XXXXXX} + registrationLocks)
   → Digital QR Pass + Vector PDF Download
   → Firebase Cloud Function v2 (syncRegistrationToSheets)
   → Secret-Verified Google Apps Script Web App (google-sheets/Code.gs)
   → Google Sheet (Columns A–J, upserted by Registration ID)
```

## Exact Sheet Columns (A–J)

| Column | Header |
|---|---|
| A | Registration ID |
| B | Full Name |
| C | Roll Number |
| D | Department |
| E | Academic Year |
| F | Phone Number |
| G | Email |
| H | Selected Event |
| I | Registration Date |
| J | Registration Status |

*(Header row is auto-created and styled automatically on first sync if the sheet is empty.)*

## Step-by-Step Setup

### 1. Create the Google Sheet & Apps Script
1. Create a new Google Sheet (e.g., `Sankranti Fest 2027 Registrations`).
2. Copy its browser URL (you can paste this into **Admin Console → Settings → Google Sheets Report URL**).
3. Go to **Extensions → Apps Script**.
4. Replace the contents of `Code.gs` with [google-sheets/Code.gs](Code.gs) and click **Save**.
5. Open **Project Settings → Script Properties** and add:
   - `SYNC_SECRET` = a strong random token (generate with `openssl rand -hex 24`)
   - `SHEET_NAME` = `Registrations`
6. Click **Deploy → New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** *(requests are authenticated strictly by `SYNC_SECRET`)*
7. Copy the deployed **Web app URL** (`https://script.google.com/macros/s/.../exec`).

### 2. Configure Firebase Functions Secrets (Server-Side Only)
> Note: Firebase Cloud Functions requires the Blaze pay-as-you-go plan (has a generous free monthly quota).

```bash
cd functions
npm install
cd ..

firebase functions:secrets:set GOOGLE_SHEETS_WEBHOOK_URL
# paste your Apps Script Web app URL

firebase functions:secrets:set GOOGLE_SHEETS_SYNC_SECRET
# paste the EXACT same SYNC_SECRET used in Apps Script

firebase deploy --only firestore:rules,functions
```

### 3. Verify & Monitor
1. Open the Admin Console at `/admin` → **Data & Sync**.
2. Register a test participant (requires valid `.env.local` Firebase config).
3. Confirm:
   - Unique `SKT27-XXXXXX` Registration ID saved in Firestore.
   - QR code renders & PDF downloads cleanly (contains Registration ID only, zero PII).
   - Sync status moves from `Pending` → `Synced` and the exact row appears in Columns A–J.
4. To test failure/retry: temporarily pause or change the webhook secret, register a participant (confirm Firestore keeps the record and status shows `Failed` with error detail), restore the secret, and click **Retry** in **Data & Sync** (confirm row appears once with no duplicate).
5. Test Excel export filters (All, Event, Department, Date Range).
