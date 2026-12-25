# Daymark — GitHub Pages + Firebase Edition

A calm, private daily journal designed for the long view: write today, and automatically revisit every previous entry from this exact calendar date across unlimited years.

## Architecture

- **Frontend:** Next.js 16 (static export via `output: 'export'`), React 19, Tailwind CSS v4
- **Auth:** Firebase Authentication (Google Sign-In via popup — compatible with GitHub Pages)
- **Database:** Cloud Firestore (`users/{uid}/entries/{YYYY-MM-DD}`) with offline IndexedDB persistence
- **Hosting:** GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`)

## Local Setup

1. Install dependencies (creates a fresh `pnpm-lock.yaml`):
   ```bash
   pnpm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Firebase Web App config values.
3. Run locally:
   ```bash
   pnpm dev
   ```
4. Verify typecheck & static build:
   ```bash
   pnpm typecheck && pnpm build
   ```

## Firebase Checklist

1. Create a Firebase project on the Spark (no-cost) plan.
2. Register a Web app (`</>`) to obtain the 6 `NEXT_PUBLIC_FIREBASE_*` values.
3. Go to **Security → Authentication → Sign-in method** → enable **Google** → **Save**.
4. Go to **Security → Authentication → Settings → Authorized domains** → add `<your-username>.github.io` (and your custom domain, if using one).
5. Go to **Databases & Storage → Firestore** → create a **Standard edition** database in **Native mode** near your region (e.g., `asia-south1`).
6. Open the **Rules** tab and paste the contents of `firestore.rules` → **Publish**. (Optionally uncomment the email check to restrict the app solely to your personal Google account.)

## GitHub Pages Deployment

1. Push this repo (including the generated `pnpm-lock.yaml`) to GitHub on branch `main`.
2. In **Settings → Secrets and variables → Actions → Variables**, add:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - *(Optional)* `NEXT_PUBLIC_BASE_PATH` — set to `/` if using a custom domain; otherwise auto-detected from your repository name.
3. In **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**.
4. Re-run the workflow in the **Actions** tab (or push a commit).

> **Note:** Firestore offline persistence caches loaded entries in IndexedDB inside your browser. That works great on personal devices; avoid using it on shared/public computers. Use the footer **Export JSON backup** button anytime to keep a local copy of all your entries.
