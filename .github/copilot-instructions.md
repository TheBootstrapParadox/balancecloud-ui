# Copilot Coding Agent Onboarding Instructions for BalanceCloud

BalanceCloud is a ledger app for managing multiple accounts, installed as a PWA. It is built
with Vue 3, PrimeVue 5, Tailwind CSS 4, Pinia and Vite.

`CLAUDE.md` describes the commands, layout, stores and configuration. `TESTING.md` describes
the tests. Both apply to you.

- Use the Node version in `../.nvmrc` and run `npm ci` before any build or test.
- Run `npm run lint`, `npm run test:unit:ci` and `npm run build` before submitting changes.
- `npm run build` needs `VITE_PRIMEUI_LICENSE` (see `.env.example`). Never commit the key.
