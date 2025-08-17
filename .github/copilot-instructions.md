# Copilot Coding Agent Onboarding Instructions for BalanceCloud

## High-Level Overview

**BalanceCloud** is a cross-platform ledger app for managing multiple accounts, built with Vue 3 and the Quasar Framework. It targets web (PWA), Cordova (mobile), and Electron (desktop) environments. The codebase is primarily TypeScript and JavaScript, using Vite for builds, Vuex for state, and Cypress/Vitest/Jest for testing. The repository is medium-large, with modular source code in `src/`, platform-specific folders, and extensive configuration and test support.

## Key Technologies
- **Frontend:** Vue 3, Quasar Framework
- **Build:** Vite, Quasar CLI
- **State:** Vuex 4
- **Routing:** Vue Router 4
- **Testing:** Vitest, Jest, Cypress
- **Languages:** TypeScript, JavaScript
- **Linting:** ESLint, Prettier
- **Other:** PWA, Cordova, Electron

## Build & Validation Instructions

### Environment Setup
- **Always run `npm install` before any build or test.**
- Node.js >= 18.x recommended. Quasar CLI and Vite are installed as dependencies.

### Development
- Start dev server (PWA mode):
  ```bash
  npm run dev
  # or
  quasar dev
  ```
- Hot reload, error reporting enabled.

### Build
- Production build (PWA):
  ```bash
  npm run build
  # or
  quasar build
  ```

### Lint
- Lint code:
  ```bash
  npm run lint
  ```
- Auto-fix lint issues:
  ```bash
  npm run lint:fix
  ```

### Testing
- **Unit tests (Vitest):**
  ```bash
  npm run test:unit
  npm run test:unit:ui
  npm run test:unit:ci
  ```
- **Unit tests (Jest, legacy):**
  ```bash
  npm run test:unit:coverage
  npm run test:unit:watch
  npm run test:unit:watchAll
  ```
- **E2E tests (Cypress):**
  ```bash
  npm run test:e2e
  npm run test:e2e:ci
  ```
- **Component tests (Cypress):**
  ```bash
  npm run test:component
  npm run test:component:ci
  ```

### Validation & CI
- Lint, build, and test steps should all pass before submitting changes.
- Coverage reports are generated in `test/jest/coverage/`.
- Quasar, Vite, and Cypress configs are in the repo root.
- CI pipelines may run all tests and linting; ensure local runs pass first.

### Troubleshooting
- If build/test fails, try cleaning `node_modules` and reinstalling.
- If Quasar extensions cause issues, check `quasar.extensions.json` and remove/re-add as needed.
- Always check for breaking changes in Quasar/Vite updates.
- For Cordova/Electron builds, additional setup may be required (see platform folders).

## Project Layout & Key Files
- **Root files:**
  - `package.json`, `quasar.conf.js`, `vite.config.js`, `tsconfig.json`, `.eslintrc.js`, `jest.config.js`, `cypress.config.ts`, `wallaby.js`, `ava.config.js`
  - `README.md`, `CLAUDE.md`, `TESTING.md`
- **Source:**
  - `src/` — main app code (Vue components, composables, store, router, types, utils)
  - `public/` — static assets
  - `test/` — test suites (jest, vitest, cypress)
  - `lib/`, `resources/` — platform and asset support
  - `src-cordova/`, `src-electron/`, `src-pwa/` — platform-specific code
- **Config:**
  - Lint: `.eslintrc.js`, `.eslintignore`, `.prettierrc.json`
  - Build: `quasar.conf.js`, `vite.config.js`, `tsconfig.json`, `jsconfig.json`
  - Test: `jest.config.js`, `cypress.config.ts`, `quasar.testing.json`, `wallaby.js`, `ava.config.js`

## Agent Guidance
- **Trust these instructions.** Only search for additional info if these are incomplete or errors are encountered.
- **Always run `npm install` before build/test.**
- **Run lint, build, and all tests before submitting changes.**
- **Check platform-specific folders for Cordova/Electron/PWA changes.**
- **Refer to `CLAUDE.md` and `TESTING.md` for additional test and architecture details.**
- **If a command fails, document the error and any workaround.**

---

For more details, see `README.md`, `CLAUDE.md`, and config files in the repo root. If you encounter missing or outdated instructions, update this file for future agents.
