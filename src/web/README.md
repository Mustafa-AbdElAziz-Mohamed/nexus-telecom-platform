# Nexus web app

Angular 22 single-page app (standalone components, signals, lazy routes) for the Nexus Telecom Platform.
Arabic and English with full right-to-left support. See the [root README](../../README.md) for the whole system.

```bash
npm ci
npm start                    # http://localhost:4200, proxies /api to http://localhost:5080
npx ng test --watch=false    # unit and page smoke tests (Vitest)
npx ng build                 # production build in dist/web/browser
```

Layout: `src/app/core` (API client, auth, i18n, formatting), `src/app/shared` (small UI components),
`src/app/layout` (shell and navigation), `src/app/features` (one file per page).
Translations live in `src/app/core/i18n/en.ts` and `ar.ts`; a test fails if their keys differ.
