import type { RouteRecordRaw } from 'vue-router';

import ZIndex from 'src/views/ZIndex.vue';
import MainLayout from 'src/views/Layout/MainLayout.vue';
import AccountsList from 'src/views/AccountsList.vue';
import AccountDetails from 'src/views/AccountDetails.vue';
import AccountTransactions from 'src/views/Account_Transactions.vue';
import ContactUs from 'src/views/ContactUs.vue';
import ForgotPassword from 'src/views/ForgotPassword.vue';
import WhatsNew from 'src/views/WhatsNew.vue';
import PageContactUs from 'src/views/PageContactUs.vue';
import SignIn from 'src/views/SignIn.vue';
import SignUp from 'src/views/SignUp.vue';
import SettingsView from 'src/views/SettingsView.vue';
import SingleTransaction from 'src/views/SingleTransaction.vue';
import TransactionTotals from 'src/views/TransactionTotals.vue';
import RecurringTransactionsList from 'src/views/RecurringTransactionsList.vue';
import RecurringTransactionDetail from 'src/views/RecurringTransactionDetail.vue';
import ViewNotFound from 'src/views/Error_ViewNotFound.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: ZIndex
  },
  {
    path: '/signin',
    component: SignIn
  },
  {
    path: '/forgotpassword',
    component: ForgotPassword
  },
  {
    path: '/signup',
    component: SignUp
  },
  {
    path: '/contact',
    meta: {
      requiresAuth: false,
      backButton: false
    },
    component: PageContactUs
  },
  {
    path: '/app',
    component: MainLayout,
    redirect: '/app/accounts',
    children: [
      {
        path: 'whats-new',
        name: 'Whats New',
        meta: {
          requresAuth: false,
          backButton: false
        },
        component: WhatsNew
      },
      {
        path: 'accounts',
        name: 'Accounts',
        meta: {
          requiresAuth: true,
          backButton: false
        },
        component: AccountsList
      },
      {
        path: 'accounts/detail/:accountId?',
        name: 'Account Details',
        meta: {
          requiresAuth: true,
          backButton: true
        },
        component: AccountDetails
      },
      {
        path: 'accounts/:accountId',
        name: 'Account Transactions',
        meta: {
          requiresAuth: true,
          backButton: false
        },
        component: AccountTransactions
      },
      {
        path: 'accounts/:accountId/transactions/:transactionId?',
        name: 'Transaction Details',
        meta: {
          requiresAuth: true,
          backButton: true
        },
        component: SingleTransaction
      },
      {
        path: 'accounts/:accountId/totals',
        name: 'Transaction Totals',
        meta: {
          requiresAuth: true,
          backButton: false
        },
        component: TransactionTotals
      },
      {
        path: 'recurring-transactions',
        name: 'Recurring Transactions',
        meta: {
          requiresAuth: true,
          backButton: false
        },
        component: RecurringTransactionsList
      },
      {
        path: 'recurring-transactions/transactions/:recurringTransactionId?',
        name: 'Recurring Transaction Detail',
        meta: {
          requiresAuth: true,
          backButton: true
        },
        component: RecurringTransactionDetail
      },
      {
        path: 'settings',
        name: 'Settings',
        meta: {
          requiresAuth: true,
          backButton: true
        },
        component: SettingsView
      },
      {
        path: 'contact',
        name: 'Contact Us',
        meta: {
          backButton: true
        },
        component: ContactUs
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    component: ViewNotFound
  }
];

export default routes;
