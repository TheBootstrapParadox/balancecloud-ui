# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Main Development Commands

Use the Node version in `../.nvmrc` (production runs 24.24.0). Copy `.env.example` to
`.env.local` and set `VITE_PRIMEUI_LICENSE`; never commit the key, the repository is public.

```bash
# Development server with hot reload (port 8080)
npm run dev

# Production build into dist/pwa (fails without VITE_PRIMEUI_LICENSE)
npm run build

# Serve the built app
npm run preview

# Lint code
npm run lint

# Fix linting issues automatically
npm run lint:fix
```

### Testing Commands

```bash
# Run all unit tests (Vitest)
npm run test:unit

# Run unit tests in CI mode
npm run test:unit:ci

# Run unit tests with UI
npm run test:unit:ui

# Run end-to-end tests (Cypress)
npm run test:e2e

# Run e2e tests in CI mode
npm run test:e2e:ci

# Run component tests (Cypress)
npm run test:component

# Run component tests in CI mode
npm run test:component:ci
```

## Project Architecture

### Framework & Tech Stack

- **Frontend Framework**: Vue 3 with PrimeVue 5 components and Tailwind CSS 4
- **Build Tool**: Vite, with vite-plugin-pwa for the service worker and manifest
- **State Management**: Pinia
- **Routing**: Vue Router 5 (hash mode)
- **Local data**: Dexie (IndexedDB) and localStorage
- **Testing**: Vitest + Cypress
- **Language**: TypeScript + JavaScript

### Key Configuration

- **API Environment**: the `API` environment variable (dev/staging/prod) when running or building.
  Without it `npm run dev` uses dev and `npm run build` uses prod. See `vite.config.ts`.
- **Development Port**: 8080
- **API Endpoints**:
  - Dev: http://localhost:8000 (or `API_HOST_OVERRIDE`)
  - Staging: https://staging.balancecloud.app
  - Production: https://balancecloud.app
- **PWA**: the worker is `service-worker.js` at the root and the manifest `manifest.json`.
  Keep both names, so installed apps update in place.

### Core Directory Structure

```
src/
├── api/              # API client configuration
├── components/       # Reusable Vue components (ui/ holds the basic building blocks)
├── composables/      # Vue composition functions
├── css/              # Tailwind entry and the app's styles
├── router/           # Vue Router configuration
├── services/         # Local database and offline sync queue
├── stores/           # Pinia stores
├── types/            # TypeScript type definitions
├── ui/               # Dialogs, notifications, loading bar, dark mode, screen size, theme
├── utils/            # Utility functions
└── views/            # Page components
```

`src/main.ts` creates the app; `src/App.vue` draws the router view and the loading bar,
notification and dialog hosts.

### Pinia Stores

- `app` - Application start-up and header height
- `auth` - Tokens, sign-in and sign-out
- `accounts` - Accounts and their transaction lists
- `transactions` - Transaction names and transaction data
- `recurringTransactions` - Recurring transactions
- `settings` - User settings (including dark mode)
- `user` - User profile
- `sync` - Online state and pending offline changes
- `toolbar` - Title, back button and toolbar actions
- `keyevents` - Keyboard event handling

### Authentication & Routing

- Protected routes use `meta.requiresAuth`
- Unauthenticated routes use `meta.requiresNoAuth`
- Router guards handle authentication redirects
- Default authenticated route: `/app/accounts`
- Sign-in route: `/signin`

### Component Testing

- Unit and component tests are in `test/vitest/__tests__/`
- Cypress component tests, when there are any, follow the `src/**/*.cy.ts` naming

### Environment Variables

Set by `vite.config.ts` and read as `import.meta.env.*`:

- `VITE_VERSION` - From package.json
- `VITE_API_HOST` - API base URL
- `VITE_API_URL` - API path prefix (/api/v1)
- `VITE_CLIENT_ID` - OAuth client id (a public client: the app sends no secret)

From `.env.local` or the environment:

- `VITE_PRIMEUI_LICENSE` - PrimeUI license key

## Testing Guidelines

Review TESTING.md for detailed testing requirements and strategies and consider the following:

1. **Component Testing**:

   - Write tests for each component's behavior with different props and states.
   - Set up Pinia store data for components that rely on it.
   - Ensure components update correctly in response to state changes.

2. **E2E Testing**:

   - Use Cypress for end-to-end tests.
   - Mock API responses for consistent testing.
   - Validate core user journeys and edge cases.

3. **Accessibility Testing**:

   - Ensure all components meet accessibility standards.
   - Use tools like Axe to automate accessibility checks.

4. **Performance Testing**:

   - Test application performance under various conditions.
   - Use tools like Lighthouse to measure performance metrics.

5. **Cross-Browser Testing**:
   - Validate application behavior in different browsers and devices.
   - Use tools like BrowserStack for cross-browser testing.

## Working rules

Load the `balancecloud-app-change-tracking` skill for any OpenSpec change or `BAL-*` ticket. A bug needs a change only when the fix changes the specs. Work on `feature/bal-<n>-<name>` or `bugfix/bal-<n>-<name>`, and squash back into `develop`.
