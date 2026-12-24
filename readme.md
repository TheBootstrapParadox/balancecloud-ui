# BalanceCloud (balance-cloud)

The BalanceCloud client app: Vue 3, PrimeVue and Vite, installed as a PWA.

## Requirements

- Node.js 22.22.2 or later, or 24.15 or later (production runs 24.24.0, see `../.nvmrc`)
- A PrimeUI license key (the free Community license qualifies)

## Install the dependencies
```bash
npm ci
```

## License key

Copy `.env.example` to `.env.local` and set `VITE_PRIMEUI_LICENSE`. The key ships inside the
built app, but never commit it: the repository is public.

## Start the app in development mode
```bash
npm run dev
```
The app is at http://localhost:8080 and talks to the API at http://localhost:8000. Without a
license key it runs with a license notice.

## Lint the files
Checks `.js` and `.vue` files.
```bash
npm run lint
```

## Run the unit tests
```bash
npm run test:unit:ci
```

## Build the app for production
```bash
npm run build
```
The result is in `dist/pwa`. The build fails if `VITE_PRIMEUI_LICENSE` is not set. It talks to
the production API; `API=staging npm run build` builds for staging.
