For Component Tests:

1. Component behavior expectations: How should components like TransactionListItem, CurrentBalance, InputCurrency behave with different props/states?
2. Business logic details:

   - How should credit vs debit accounts display differently?
   - What validation rules apply to transaction forms?
   - How should currency formatting work?

3. User interaction flows: What should happen when users click transaction items, toggle clear mode, etc?

For E2E Tests:

1. Authentication flow:

   - Test user credentials or mock API responses?
   - Expected behavior for invalid login attempts?

2. Core user journeys:

   - Creating/editing accounts and transactions
   - Filtering and searching transactions
   - Account balance calculations

3. API endpoints/data structure:

   - What does a typical API response look like for accounts/transactions?
   - Should tests use real API calls or mocked data?

4. App-specific selectors: What data-cy attributes should be added to key elements?

====================================

# Component Testing requirements:

1 CurrentBalance.vue

- Should display the correct balance based on account type (credit/debit)
- Should handle different currency formats correctly
- Should update when transactions are added/removed

2. FormErrors.vue
3. InputButtonGroup.vue
4. InputCurrency.vue
5. InputPassword.vue
6. InputSelect.vue
7. InputSwitch.vue
8. InputText.vue
9. NavigationLink.vue
10. SkeletonList.vue
11. StartingBalance.vue
12. TransactionListItem.vue
13. TransactionsFilter.vue
14. Account_Transactions.vue
15. AccountDetails.vue
16. AccountsList.vue
17. ContactUs.vue
18. Error_ViewNotFound.vue
19. ForgotPassword.vue
20. PageContactUs.vue
21. SettingsView.vue
22. SignIn.vue
23. SignUp.vue
24. SingleTransaction.vue
25. TransactionTotals.vue
26. WhatsNew.vue _(deprecated)_
27. ZIndex.vue

Mock store data for components that rely on store state, such as CurrentBalance, TransactionListItem, and TransactionsFilter.
Ensure that components handle state changes correctly and update the UI accordingly.

====================================

# e2e Testing requirements:

1. Mock API responses for accounts and transactions
2. Test user authentication flow
3. Validate core user journeys:

- Creating/editing accounts and transactions
- Filtering and searching transactions
- Account balance calculations

4. Use data-cy attributes for key elements to facilitate testing
5. Ensure proper error handling and validation in forms
6. Test UI responsiveness and component interactions
7. Validate that the application behaves correctly with different user roles (if applicable)
8. Ensure that the application handles edge cases, such as no transactions or accounts available
9. Test the application's performance under various conditions (e.g., large number of transactions)
10. Validate that the application meets accessibility standards (e.g., ARIA roles, labels)
11. Ensure that the application is compatible with different browsers and devices
12. Test the application's state management (e.g., Pinia store updates)

## Example user flow

1. User Signs up
2. User creates a new Savings Account
3. User enters the starting balance
4. User adds a transaction to the account
5. User views the account details
6. User adds four more transactions
7. User filters transactions by date
8. User searches for a specific transaction
9. User views the current balance
10. User logs out

====================================

# API layer tests

```bash
npm run test:unit:ci         # all unit tests, once
npm run test:unit            # watch mode
npm run test:unit:coverage   # with coverage of src/api, src/stores and src/services
```

The tests in `test/vitest/__tests__/api/` run against a mock server ([MSW](https://mswjs.io)). No backend is needed.

- Call `useApiServer()` once in the file, then answer requests with `reply()` or `networkError()` from `test/vitest/helpers/server.ts`.
- A request with no mock fails the test that made it, even if the code catches the error.
- Wait for requests the code starts without awaiting (`vi.waitFor`), or they land in the next test.
- Mock the app's UI pieces with `vi.mock('src/ui/dialog', async () => (await import('../../helpers/ui-api')).dialogMock());`
  (likewise `loadingBarMock` and `darkMock`).
- A test for a known defect uses `it.fails` and names its ticket. When the defect is fixed the test starts failing: change it to `it`.

# UI component tests

Tests for every component, view and layout are in `test/vitest/__tests__/components/` and `views/`. Mount with `mountWithApp()` from `test/vitest/helpers/mount.ts`. Do not import the UI library or select its classes in a test file; put library-specific interactions in a `helpers/ui-*.ts` file.

## Check these by hand

The test DOM cannot do these, so check them in a browser and on a phone, before and after the PrimeVue migration:

- Swipe a transaction left to clear and right to delete
- Pull to refresh and infinite scroll on the transaction list
- Masking in the amount fields
- Password reveal, toasts and keyboard shortcuts
- The date picker on totals, the phone drawer, the theme change and reload
- "Change Password" and "Delete my account" in settings
- Renaming an existing transaction with the name picker
