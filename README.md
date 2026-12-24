<div align="center">

# 🪁 Sankranti Fest 2027

### *Fly High. Celebrate Higher.*

A cinematic, interactive, scroll-reactive **Makar Sankranti Kite Festival** web platform built for college event management — combining real-time **3D flying kite animations**, **Firebase Firestore registration**, **QR digital event passes (PDF)**, **public mobile-camera verification**, **automatic Google Sheets synchronization**, **Excel export**, and a **role-based Admin Dashboard**.

<br />

![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.169-000000?style=for-the-badge&logo=three.js&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-11-FF0055?style=for-the-badge&logo=framer&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-11-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Google Sheets](https://img.shields.io/badge/Google_Sheets-Apps_Script-34A853?style=for-the-badge&logo=googlesheets&logoColor=white)

<br />

[Overview](#-project-overview) • [Features](#-key-features) • [Tech Stack](#-technology-stack) • [Architecture](#-project-architecture) • [Local Setup](#-installation--local-setup) • [Firebase](#-firebase-configuration) • [Google Sheets](#-google-sheets-integration) • [Admin Guide](#-admin-dashboard-guide) • [QR Verification](#-qr-verification-guide) • [Deployment](#-deployment-vercel) • [Security](#-security)

</div>

---

## 🌟 Project Overview

**Sankranti Fest 2027** (`sankranti-fest`) is a full-stack college festival web application designed for **Rama Chandra College of Engineering** to deliver an immersive digital Sankranti celebration alongside a reliable registration and gate check-in system.

### What It Solves
- **For Participants:** Experience a vibrant royal-blue-to-golden-sunset festival sky with live 3D kites synchronized to scroll progress, learn about Makar Sankranti traditions and safety rules, register for **Kite Flying** in seconds, receive a unique Registration ID (`SKT27-XXXXXX`), and download a crisp PDF Digital Event Pass with a scannable QR verification code.
- **For Organizers & Admins:** Manage participant registrations, prevent duplicate entries automatically, scan/verify QR passes at entry gates, export filtered `.xlsx` reports, monitor automatic Google Sheets synchronization, update the live countdown timer (`Asia/Kolkata`) and contact details with zero code changes, and delegate role-based access to co-admins.

---

## ✨ Key Features

| Area | Implemented Capabilities |
|---|---|
| **Public Website** | Responsive single-page layout (`Home`, `About`, `Events`, `Rules`, `Registration`, `Contact`), glassmorphic pill navbar with active section underline, animated loading screen, desktop-only kite cursor, continuous scroll-altitude progress rail, and live countdown timer synced from Firestore (`Asia/Kolkata`). |
| **3D Kite & Scroll Engine** | Fixed full-viewport **Three.js / React Three Fiber** canvas with 11 scroll-choreographed 3D patang kites, procedural traditional Indian canvas textures (quad color-block, Bandhani, Rangoli, Jaipur chevron, Peacock), vertex-level wind flutter, multi-strand silk ribbons, dynamic catenary strings, and smooth reverse motion on scroll-up. Dedicated interactive foreground 3D Hero kite responds to mouse and touch. Includes a lightweight SVG fallback for non-WebGL browsers and respects `prefers-reduced-motion`. |
| **Single Flagship Event** | Features **Kite Flying** as the sole active festival event in both the Events showcase and Registration form (with a Super Admin cleanup utility to safely remove obsolete event definitions from Firestore without deleting existing participant records). |
| **Registration System** | Validates Full Name, Roll Number, Department (including `CSE (Cyber Security)`), Academic Year, Phone Number, and Email Address. Atomic Firestore transaction + deterministic lock documents prevent duplicate registrations by roll number or email for the same event. Synchronous double-submit guard prevents duplicate clicks. Never displays fake success messages when Firebase is unconfigured. |
| **Digital Pass & PDF** | Automatically generates a unique opaque Registration ID (`SKT27-XXXXXX`), encodes a public verification URL (`/verify/:id`) in a high-res PNG QR code (`errorCorrectionLevel: H`), displays a responsive pass card (Name, ID, Roll Number, Department, Academic Year, Event, Issued Date, Venue, Status, QR), and exports a compressed vector PDF via `jsPDF`. |
| **Public QR Verification** | Scanning a pass QR with any mobile camera opens `/verify/:id` (no login required), verifies against the non-PII `publicPasses/{id}` mirror (with Cloud Function fallback `verifyRegistrationPublic`), and shows **`VERIFIED`**, **`Registration Cancelled`**, or **`Registration Not Found`** without exposing phone numbers, emails, names, or roll numbers. |
| **Admin Dashboard (`/admin`)** | Protected by Firebase Auth + Firestore RBAC (`super_admin` and `admin` roles with granular tab permissions). Organized into **8 dedicated sections**: Dashboard Overview (KPIs & charts), Registration Management, QR Verify Scanner (camera + image upload + manual ID), Google Sheets Synchronization Monitor, Excel Export, Festival Settings (countdown date/time picker + live preview), Contact Information Settings, and Admin Management (Super Admin only). |
| **Data & Reporting** | Automatic backend Google Sheets sync (`Columns A–J`) via Firebase Cloud Functions v2 + idempotent Google Apps Script webhook, failure tracking with retry support, and formatted `.xlsx` Excel export filtered by department, status, and date range. |

> **Note:** All background/ambient audio has been intentionally removed from the application.

---

## 🛠️ Technology Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| **React** | `^18.3.1` | Component-based UI architecture |
| **Vite** | `^6.0.5` | Dev server, HMR, and optimized production bundling |
| **Tailwind CSS** | `^3.4.17` | Utility-first responsive styling & custom glassmorphism utilities |
| **React Router DOM** | `^6.28.1` | Client routing (`/`, `/admin`, `/verify/:id`) |
| **Three.js** | `^0.169.0` | Procedural 3D patang kite meshes, lighting, and vertex flutter |
| **React Three Fiber** | `^8.17.10` | Declarative React renderer for Three.js |
| **Framer Motion** | `^11.15.0` | Scroll-linked choreography (`useScroll`, `useSpring`, `useTransform`) & transitions |
| **Lucide React** | `^0.468.0` | Crisp UI icon set |
| **Recharts** | `^2.15.0` | Admin dashboard charts (event breakdown, departments, trends) |

### Pass, QR & Export Utilities
| Technology | Version | Purpose |
|---|---|---|
| **qrcode** | `^1.5.4` | High-resolution PNG QR code generation |
| **jsPDF** | `^2.5.2` | Vector PDF Digital Registration Pass download |
| **jsQR** | `^1.4.0` | Browser camera & image-upload QR decoding in Admin Scanner |
| **xlsx** | `^0.18.5` | Formatted Excel (`.xlsx`) export with auto-filters |

### Backend & Integrations
| Technology | Version / Runtime | Purpose |
|---|---|---|
| **Firebase Web SDK** | `^11.1.0` | Authentication, Cloud Firestore, Callable Cloud Functions |
| **Firebase Cloud Functions v2** | Node.js `20` (`firebase-functions ^6.0.1`, `firebase-admin ^12.6.0`) | Google Sheets sync triggers/retry, RBAC admin management, public verification fallback |
| **Google Apps Script** | Web App (`google-sheets/Code.gs`) | Secret-verified, lock-protected, idempotent row upsert into Google Sheets |
| **Typography** | Google Fonts (`Poppins`, `Lobster Two`) | Body/UI sans-serif & sculpted festival display title |

---

## 📂 Project Architecture

```text
sankranti-fest/
├── index.html                          # Entry HTML, meta tags, Google Fonts (Poppins, Lobster Two)
├── package.json                        # Frontend dependencies and npm scripts
├── vite.config.js                      # Vite config with manual chunk splitting (three, firebase, docs)
├── tailwind.config.js                  # Theme colors, display/sans fonts, keyframes
├── postcss.config.js                   # PostCSS plugins (Tailwind, Autoprefixer)
├── firebase.json                       # Firestore rules, Cloud Functions source, SPA hosting rewrites
├── firestore.rules                     # Strict RBAC, validation, non-PII publicPasses & lock rules
├── .gitignore                          # Excludes node_modules, dist, .env*, .firebase
├── public/
│   └── assets/
│       ├── hero-sankranti-horizon.jpg  # Kite-free sunset horizon background layer
│       ├── about-sankranti-courtyard.jpg # Cultural storytelling photo (About section)
│       └── event-kite-flying.jpg       # Flagship Kite Flying event photo
├── functions/
│   ├── package.json                    # Cloud Functions v2 dependencies (Node 20)
│   └── index.js                        # Sheets sync triggers, retry callable, verify callable, RBAC admin APIs
├── google-sheets/
│   ├── Code.gs                         # Idempotent Google Apps Script webhook (Columns A–J)
│   └── SETUP.md                        # Step-by-step Google Sheets & Secrets guide
└── src/
    ├── main.jsx                        # React root mount
    ├── App.jsx                         # Router (/, /verify/:id, /admin) with lazy loading
    ├── index.css                       # Glassmorphism, 3D title typography, shimmer utilities
    ├── config/
    │   └── festivalDefaults.js         # Default settings, IST helpers, Kite Flying event, departments, rules
    ├── lib/
    │   ├── firebase.js                 # Conditional Firebase initialization & env validation
    │   ├── firestoreService.js         # Atomic registration, live settings, public verify, RBAC helpers
    │   ├── passGenerator.js            # Verification URL builder, QR generator, vector jsPDF downloader
    │   ├── excelExport.js              # Date-range filtering & formatted .xlsx generation
    │   └── deviceProfile.js            # Mobile/touch/WebGL/reduced-motion detection hook
    ├── pages/
    │   ├── HomePage.jsx                # Main seamless 6-section festival experience
    │   ├── AdminPage.jsx               # Protected admin auth gate & RBAC profile loader
    │   └── VerifyPassPage.jsx          # Public mobile-friendly QR verification page (/verify/:id)
    └── components/
        ├── AtmosphereSky.jsx           # Scroll-morphing royal-blue-to-sunset sky & backlit clouds
        ├── CinematicSection.jsx        # Reversible scroll-choreographed section wrapper & heading reveals
        ├── CountdownTimer.jsx          # Animated live Days/Hours/Mins/Secs timer (Asia/Kolkata)
        ├── CustomCursor.jsx            # Desktop-only kite cursor (disabled on touch devices)
        ├── DigitalPass.jsx             # Responsive pass preview, QR state machine, PDF download
        ├── EventArtwork.jsx            # Vector fallback illustrations
        ├── InteractiveHeroKite.jsx     # Interactive 3D foreground hero kite (mouse/touch tilt)
        ├── KiteMesh.jsx                # Curved 3D diamond patang with flutter physics & 5 silk ribbons
        ├── KiteTextures.js             # Procedural CanvasTexture generator for traditional patterns
        ├── LightweightKiteFallback.jsx # SVG scroll-reactive fallback for non-WebGL / reduced motion
        ├── LoadingScreen.jsx           # Animated festival loader with smooth fade-out
        ├── Navbar.jsx                  # Pill glass navbar, active underline, Admin Login, mobile menu
        ├── ScrollKiteCanvas.jsx        # Continuous 11-kite 3D scroll trajectory engine
        ├── ScrollProgressRail.jsx      # Desktop right-edge altitude navigation rail
        ├── ThreeErrorBoundary.jsx      # WebGL crash fallback boundary
        ├── sections/
        │   ├── HeroSection.jsx
        │   ├── AboutSection.jsx
        │   ├── EventsSection.jsx
        │   ├── RulesSection.jsx
        │   ├── RegistrationSection.jsx
        │   └── ContactSection.jsx
        └── admin/
            ├── AdminLogin.jsx
            ├── AdminDashboard.jsx
            ├── AdminOverview.jsx
            ├── AdminRegistrations.jsx
            ├── AdminQRScanner.jsx
            ├── AdminDataManagement.jsx
            ├── AdminExcelExport.jsx
            ├── AdminFestivalSettings.jsx
            ├── AdminContactSettings.jsx
            └── AdminManagement.jsx
```

---

## 💻 Installation & Local Setup

### Prerequisites
- **Node.js** `v18+` (Node `20` recommended for Cloud Functions)
- **npm** `v9+`
- **Git**

### Local Development
```bash
git clone https://github.com/USERNAME/sankranti-fest.git
cd sankranti-fest
npm install
npm run dev
```
Open `http://localhost:5173` (Admin Console at `http://localhost:5173/admin`).

### Available Scripts
| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server with Hot Module Replacement |
| `npm run build` | Build optimized production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |

### Environment Variables (`.env.local`)
Create a `.env.local` file in the project root (already ignored by `.gitignore`). **Never commit `.env.local` or share private keys.**

```env
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_FUNCTIONS_REGION=us-central1
```

> If any of the 6 required `VITE_FIREBASE_*` keys are missing, the app disables live submission instead of faking success and provides a clearly watermarked **`PREVIEW ONLY`** layout test mode for checking QR rendering and PDF export.

---

## 🔥 Firebase Configuration

1. **Create a Firebase Project** in the [Firebase Console](https://console.firebase.google.com/).
2. **Register a Web App (`</>`)** and copy its config values into `.env.local`.
3. **Enable Authentication:** Go to **Build → Authentication → Sign-in method** and enable **Email/Password**.
4. **Create Cloud Firestore:** Go to **Build → Firestore Database → Create database**.
5. **Deploy Security Rules:**
   ```bash
   firebase deploy --only firestore:rules
   ```
   *(Or paste the contents of `firestore.rules` into **Firestore Database → Rules** and click **Publish**.)*
6. **Grant First Super Admin Access:**
   - In **Authentication → Users**, click **Add user** and create your admin email + strong password.
   - Copy the generated **User UID**.
   - In **Firestore Database**, create collection `admins` → Document ID = **`<your-User-UID>`** → field `active` = `true` (`boolean`). *(An existing `admins/{uid}` document with `active: true` and no `role` field is automatically treated as the protected primary `super_admin`.)*
7. **Deploy Cloud Functions *(optional, requires Blaze plan)*:**
   Needed for automatic Google Sheets synchronization, admin-only retry calls, RBAC admin account creation (`createAdminUser` / `updateAdminUser` / `removeAdminUser`), and the `verifyRegistrationPublic` fallback.
   ```bash
   cd functions
   npm install
   cd ..
   firebase deploy --only functions
   ```

### Firestore Collections Used
| Collection / Doc | Access | Purpose |
|---|---|---|
| `settings/festival` | Public read, Admin write | Countdown date/time (`Asia/Kolkata`), venue, contact info, social URLs, Google Sheet URL |
| `events/kite-flying` | Public read, Admin write | Single flagship event definition |
| `registrations/{id}` | Public validated create, Admin read/update/delete | Full private participant record + `passGenerated` + `sheetsSync*` status |
| `publicPasses/{id}` | Public `get` only (`list` denied), Admin update | Non-PII verification mirror (`registrationId`, `eventName`, `status`, `updatedAt`) |
| `registrationLocks/{key}` | Public `get` / create-if-absent, Admin manage | Atomic duplicate prevention per roll number/email & event |
| `admins/{uid}` | Owner `get` / Super Admin list, **No client writes** | RBAC role, permissions, active flag, protected status |

---

## 📊 Google Sheets Integration

Firebase Firestore remains the **primary source of truth**; Google Sheets serves as an automatically synchronized reporting spreadsheet using a **zero-secret-in-frontend** architecture.

### Sync Flow
```text
Registration Form → Atomic Firestore Transaction (registrations/{id} + publicPasses/{id})
                  → Cloud Function v2 (syncRegistrationToSheets)
                  → Secret-Verified Google Apps Script Web App (google-sheets/Code.gs)
                  → Google Sheet (Columns A–J, upserted by Registration ID)
```

### Sheet Schema (Columns A–J)
| A | B | C | D | E | F | G | H | I | J |
|---|---|---|---|---|---|---|---|---|---|
| Registration ID | Full Name | Roll Number | Department | Academic Year | Phone Number | Email | Selected Event | Registration Date | Registration Status |

### Setup Summary *(full guide in [`google-sheets/SETUP.md`](google-sheets/SETUP.md))*
1. Create a Google Sheet and open **Extensions → Apps Script**.
2. Paste `google-sheets/Code.gs` and set **Script Properties**: `SYNC_SECRET` (strong random token) and `SHEET_NAME` (`Registrations`).
3. Deploy as a **Web app** (*Execute as: Me*, *Who has access: Anyone* — requests are verified by `SYNC_SECRET` and serialized via `LockService`).
4. Save secrets in **Firebase Secret Manager** (never in frontend env files):
   ```bash
   firebase functions:secrets:set GOOGLE_SHEETS_WEBHOOK_URL
   firebase functions:secrets:set GOOGLE_SHEETS_SYNC_SECRET
   firebase deploy --only functions
   ```
5. Paste the spreadsheet's browser URL into **Admin Console → Festival Settings → Google Sheets Report URL** so admins can open it straight from **Sheets Sync**.

### Failure Handling & Idempotency
- If Google Sheets is temporarily unreachable, the Firestore registration is **never lost**.
- The Cloud Function records `sheetsSyncStatus: "failed"`, increments `sheetsSyncAttempts`, and saves the error message.
- Clicking **Retry** in **Admin → Sheets Sync** invokes `retrySheetsSync`, and `Code.gs` searches Column A first — updating in-place rather than creating duplicate rows.
- Status updates (`checked_in`, `cancelled`) trigger `syncRegistrationStatusToSheets` to keep Column J current.

---

## 🛡️ Admin Dashboard Guide

Navigate to **`/admin`** and sign in with an authorized Firebase Authentication account.

| Tab | Role / Permission | Capabilities |
|---|---|---|
| **Overview** | `overview` | KPI cards, registration trend chart, department breakdown |
| **Registrations** | `registrations` | Search, filter by department/status, view details modal, update status |
| **QR Verify** | `scanner` | Live camera scanner (`jsQR`), upload QR screenshot, manual ID lookup, one-click Check In |
| **Sheets Sync** | `sheets` | Monitor `Synced` / `Pending` / `Failed` counts, error details, individual or bulk Retry, Google Sheet link |
| **Excel Export** | `exports` | Download all or filtered `.xlsx` spreadsheets by department, status, and date range |
| **Festival Settings** | `festivalSettings` | Update festival name, venue, **countdown date & time (`Asia/Kolkata`)** with live preview, Google Sheet URL, and safe obsolete-event cleanup |
| **Contact Settings** | `contactSettings` | Edit college name, organizer, contact person, phones, email, address, map URL, Instagram, YouTube, and other social links (validated; optional fields can stay blank) |
| **Admin Management** | **Super Admin only** | Add new admins (no passwords stored in Firestore; returns one-time setup link), assign granular permissions, activate/deactivate, or remove access (primary owner protected) |

> **Never publish or hardcode default admin passwords** in code or documentation.

---

## 📱 QR Verification Guide

1. Participant completes registration for **Kite Flying**.
2. Atomic Firestore transaction creates a unique opaque ID (`SKT27-XXXXXX`) in `registrations/{id}` and a non-PII mirror in `publicPasses/{id}`.
3. Digital pass generates a high-resolution PNG QR code encoding **`https://<your-domain>/verify/SKT27-XXXXXX`** (zero personal information inside the QR).
4. Participant downloads the compressed vector PDF pass.
5. Scanning the QR with any standard mobile camera opens `/verify/SKT27-XXXXXX` directly in the browser (no login required).
6. Result states:
   - **Confirmed / Checked In:** Displays `VALID REGISTRATION`, `Successfully Registered!`, `Sankranti Fest 2027`, Registration ID, `Event: Kite Flying`, and **`VERIFIED`**.
   - **Cancelled by Admin:** Displays **`Registration Cancelled`**.
   - **Invalid / Unknown ID:** Displays **`Registration Not Found`**.

> **Privacy:** The public verification page never displays phone numbers, email addresses, roll numbers, or participant names.

---

## 🚀 Deployment (Vercel)

1. Push this repository to GitHub (confirm `.env.local` is **not** committed).
2. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import `sankranti-fest`.
3. Configure build settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add all **Environment Variables** in **Project Settings → Environment Variables**:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_FUNCTIONS_REGION` *(optional, defaults to `us-central1`)*
5. Add **SPA Rewrite Support** so direct loads of `/admin` and `/verify/:id` do not return 404 on Vercel. Create a `vercel.json` at the repo root before deploying:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
6. Click **Deploy**, then add your live Vercel domain to **Firebase Console → Authentication → Settings → Authorized domains** so Admin sign-in works.
7. *(Optional)* Add a custom domain under **Vercel → Project Settings → Domains**.

> **Alternative:** `firebase.json` is already configured with `hosting.rewrites` for **Firebase Hosting** (`firebase deploy --only hosting`).

---

## 📸 Screenshots

Add captured screenshots of your live deployment to `docs/screenshots/` and link them below:

| View | Preview |
|---|---|
| **Home / Hero Section & 3D Kites** | *`![Hero Section](docs/screenshots/hero.png)` — Placeholder* |
| **Scroll-Reactive Kite Animations** | *`![Kite Animations](docs/screenshots/scroll-kites.png)` — Placeholder* |
| **Kite Flying Event Section** | *`![Events Section](docs/screenshots/events.png)` — Placeholder* |
| **Registration Form** | *`![Registration Form](docs/screenshots/registration.png)` — Placeholder* |
| **Digital Registration Pass (PDF)** | *`![Digital Pass](docs/screenshots/digital-pass.png)` — Placeholder* |
| **Mobile QR Verification Page** | *`![QR Verification](docs/screenshots/qr-verify.png)` — Placeholder* |
| **Admin Dashboard** | *`![Admin Dashboard](docs/screenshots/admin-dashboard.png)` — Placeholder* |
| **Mobile Responsive View** | *`![Mobile View](docs/screenshots/mobile.png)` — Placeholder* |

---

## 🔐 Security

### Implemented Protections
- **Firebase Authentication & RBAC:** `/admin` requires an authenticated Firebase user with an active `admins/{uid}` document; role (`super_admin` vs `admin`) and granular permissions control access.
- **Firestore Security Rules (`firestore.rules`):** Client SDK writes to `admins/{uid}` are blocked (`allow write: if false`). Full `registrations` records are readable/updatable/deletable only by active admins (with a narrow create validation rule and safe `passGenerated: true` update exception).
- **Non-PII QR & Public Verification:** QR codes carry only the verification URL and opaque `SKT27-XXXXXX` ID. `publicPasses/{id}` allows single-doc `get` only (`allow list: if false`) and stores zero personal data.
- **Server-Side Secrets Only:** Google Sheets webhook URL, sync secret, and Firebase Admin SDK operations live strictly inside Firebase Cloud Functions v2 / Secret Manager — never in frontend bundles.
- **Admin Lifecycle Safety:** Passwords are never stored in Firestore; new admins receive a one-time password setup link. The primary Super Admin cannot be deactivated, demoted, or removed.
- **Environment Protection:** `.env.local` is ignored by `.gitignore`.

### Production Recommendations
- Enable **Firebase App Check** to protect Firestore and callable Cloud Functions from automated abuse.
- Rotate `GOOGLE_SHEETS_SYNC_SECRET` periodically and restrict Google Sheet sharing access to trusted organizers only.
- Regularly verify `firestore.rules` after any schema updates and test on Firebase Emulators before deploying.

---

## 🤝 Contributing

1. **Fork** the repository.
2. Create a feature branch:
   ```bash
   git checkout -b feature/your-improvement
   ```
3. Commit your changes with clear messages:
   ```bash
   git commit -m "Add clear description of change"
   ```
4. Push to your fork and open a **Pull Request** describing what changed and how you tested it.

---

## 📄 License

No `LICENSE` file is currently included in this repository. All rights remain unspecified until a license is added by the repository owner.

---

## 🙏 Acknowledgements

- Built for the **Sankranti Fest 2027** celebration at **Rama Chandra College of Engineering**.
- Powered by the open-source ecosystem: **React**, **Vite**, **Tailwind CSS**, **Three.js**, **React Three Fiber**, **Framer Motion**, **Lucide Icons**, **Recharts**, **QRCode**, **jsPDF**, **jsQR**, **SheetJS (`xlsx`)**, **Firebase**, and **Google Apps Script**.
