# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Main Development Commands

```bash
# Development server with hot reload (PWA mode)
npm run dev

# Production build (PWA mode)
npm run build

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

- **Frontend Framework**: Vue 3 + Quasar Framework
- **Build Tool**: Vite (via @quasar/app-vite)
- **State Management**: Vuex 4
- **Routing**: Vue Router 4
- **Testing**: Vitest + Cypress
- **Language**: TypeScript + JavaScript
- **PWA**: Service worker enabled

### Key Configuration

- **API Environment**: Controlled via `process.env.API` (dev/staging/prod)
- **Development Port**: 8080
- **API Endpoints**:
  - Dev: http://localhost:8000
  - Staging: https://staging.balancecloud.app
  - Production: https://balancecloud.app
- **Router Mode**: Hash mode for PWA compatibility

### Core Directory Structure

```
src/
├── api/              # API client configuration
├── boot/             # Quasar boot files (bootstrap, components, messages)
├── components/       # Reusable Vue components
├── composables/      # Vue composition functions
├── router/           # Vue Router configuration
├── store/            # Vuex modules (auth, accounts, transactions, etc.)
├── types/            # TypeScript type definitions
├── utils/            # Utility functions
└── views/            # Page components
```

### Store Modules

The Vuex store is modularized with these core modules:

- `app` - Application state
- `auth` - Authentication state
- `accounts` - Account management
- `cache` - Data caching
- `keyevents` - Keyboard event handling
- `settings` - User settings
- `transactions` - Transaction data
- `toolbar` - UI toolbar state
- `user` - User profile data

### Authentication & Routing

- Protected routes use `meta.requiresAuth`
- Unauthenticated routes use `meta.requiresNoAuth`
- Router guards handle authentication redirects
- Default authenticated route: `/app/accounts`
- Sign-in route: `/signin`

### Component Testing

- Component tests located in `src/components/__tests__/`
- Uses Cypress for component testing
- Test files follow `*.cy.ts` naming convention

### Environment Variables

Available in build process via `quasar.conf.js`:

- `VERSION` - From package.json
- `API_HOST` - API base URL
- `API_URL` - API path prefix (/api/v1)
- `CLIENT_ID` & `CLIENT_SECRET` - OAuth credentials

### Development Notes

- PWA mode is the primary build target
- Uses hash routing for PWA compatibility
- Quasar extensions configured: testing-unit-vitest, testing-e2e-cypress, testing-security
- TypeScript support enabled
- Material Icons and Roboto font included

## Testing Guidelines

Review TESTING.md for detailed testing requirements and strategies and consider the following:

1. **Component Testing**:

   - Write tests for each component's behavior with different props and states.
   - Mock Vuex store data for components that rely on it.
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
