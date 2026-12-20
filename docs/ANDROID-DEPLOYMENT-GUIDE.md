# ST Template World — Android deployment guide

Production frontend URL: https://sat289.github.io/web/
GitHub repository: https://github.com/sat289/web

## Important status
This ZIP is a frontend candidate, not a fully production-ready release. The backend URL is intentionally blank. AI, Firebase admin and secure GitHub publishing are not live until configured and tested. Browser-to-GitHub publishing has been disabled because storing a personal access token in a webpage is unsafe.

## 1. Back up the current website first
1. Open https://github.com/sat289/web on Android Chrome.
2. Confirm you are in the `main` branch.
3. Download the current repository ZIP or use GitHub's file history before replacing anything.
4. Keep the backup; do not delete the current live files until the new version is tested.

## 2. Upload the frontend
1. Extract this ZIP on your Android phone.
2. In the `sat289/web` repository, upload the website files and folders to the repository root (not the ZIP itself and not an extra enclosing folder).
3. Keep the `index.html` file at the repository root.
4. Do not upload any real `.env`, API key, GitHub token, Firebase service-account JSON or other secret.
5. Commit changes to `main`.
6. In repository Settings → Pages, confirm the existing publishing source and branch are still selected.
7. Open https://sat289.github.io/web/ and test pages.

## 3. Backend is separate
GitHub Pages serves static HTML/CSS/JS only. It cannot run `backend/server.js`. Deploy the backend separately to a compatible server host. Set its `ALLOWED_ORIGINS` to exactly `https://sat289.github.io` (the browser origin; do not include `/web/`). Add provider and service credentials only as server-side secrets.

## 4. Before enabling admin publishing
The current admin UI has direct browser-to-GitHub access disabled. This is intentional. Do not re-enable it by putting a token into JavaScript or localStorage. The backend must implement all required admin operations, verify Firebase ID tokens and roles, validate every requested path and content type, and log changes before publishing is enabled.

## 5. Before enabling ST AI
Set a backend URL in `js/site-config.js` only after the backend is deployed and tested. Store the Gemini key as a server-side secret, never in this repository. Provider account age requirements and terms must be followed; a parent/guardian should manage any account requiring an adult.

## 6. Final tests
- Check `/`, `/templates.html`, `/ai.html`, `/about.html`, `/privacy.html`, `/terms.html`, `/admin-login.html`.
- Test mobile layout and navigation.
- Confirm `robots.txt` and `sitemap.xml` use the GitHub Pages project URL.
- Test AI health and admin authorization only after backend deployment.
- Keep AdSense disabled until approval.
