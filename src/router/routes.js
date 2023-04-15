import MainLayout from 'src/views/Layout/MainLayout';
import AccountsList from 'src/views/AccountsList';
import AccountDetails from 'src/views/AccountDetails';
import AccountTransactions from 'src/views/Account_Transactions';
import ContactUs from 'src/views/ContactUs';
import ForgotPassword from 'src/views/ForgotPassword';
import WhatsNew from 'src/views/WhatsNew';
import PageContactUs from 'src/views/PageContactUs';
import RewardAd from 'src/views/RewardAd';
import SignIn from 'src/views/SignIn';
import SignUp from 'src/views/SignUp';
import SettingsView from 'src/views/SettingsView';
import SingleTransaction from 'src/views/SingleTransaction';
import TransactionTotals from 'src/views/TransactionTotals';

const routes = [
  {
    path: '/',
    component: {
      render() {
        return document.createElement('section');
      },
      created() {
        this.$router.push(this.$store.getters.isAuthenticated ? '/app/accounts' : '/signin');
      }
    }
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
        path: 'accounts/:accountId?',
        name: 'Transactions',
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
          backButton: true
        },
        component: TransactionTotals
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
        path: 'reward',
        meta: {
          backButton: true
        },
        component: RewardAd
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
    path: '*',
    component: () => import('src/views/Error_ViewNotFound.vue')
  }
];

export default routes;
