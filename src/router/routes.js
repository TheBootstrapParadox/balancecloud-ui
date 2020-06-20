import MainLayout from '@/views/Layout/MainLayout'
import Accounts from '@/views/Accounts'
import AccountDetails from '@/views/Account'
import AccountTransactions from '@/views/Account_Transactions'
import TransactionDetails from '@/views/Transaction'
import WhatsNew from '@/views/WhatsNew'
import Settings from '@/views/Settings'

const routes = [
  {
    path: '/',
    component: MainLayout,
    redirect: '/authenticate',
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
          backButton: false,
        },
        component: Accounts
      },
      {
        path: 'accounts/detail/:accountId?',
        name: 'Account Details',
        meta: {
          requiresAuth: true,
          backButton: true,
        },
        component: AccountDetails
      },
      {
        path: 'accounts/:accountId?',
        name: 'Transactions',
        meta: {
          requiresAuth: true,
          backButton: false,
        },
        component: AccountTransactions
      },
      {
        path: 'accounts/:accountId/transactions/:transactionId?',
        name: 'Transaction Details',
        meta: {
          requiresAuth: true,
          backButton: true,
        },
        component: TransactionDetails
      },
      {
        path: 'settings',
        name: 'Settings',
        meta: {
          requiresAuth: true,
          backButton: false,
        },
        component: Settings
      },
      {
        path: 'authenticate',
        component: {
          created() {
            console.log('authenticate route created')
            if (this.$store.getters.isAuthenticated) {
              this.$router.replace('/accounts')
            } else {
              this.$router.replace('/login')
            }
          }
        }
      }
    ],
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login')
  },
  {
    path: '/signup',
    name: 'Sign up',
    component: () => import('@/views/Signup')
  },
]

export default routes
