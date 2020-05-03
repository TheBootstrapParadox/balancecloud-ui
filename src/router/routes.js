const routes = [
  {
    path: '/',
    component: () => import('@/views/Layout/MainLayout'),
    redirect: '/authenticate',
    children: [
      {
        path: 'accounts',
        name: 'Accounts',
        meta: {
          requiresAuth: true,
          backButton: false,
        },
        component: () => import('@/views/Accounts')
      },
      {
        path: 'accounts/detail/:accountId?',
        name: 'Account Details',
        meta: {
          requiresAuth: true,
          backButton: true,
        },
        component: () => import('@/views/Account')
      },
      {
        path: 'accounts/:accountId?',
        name: 'Transactions',
        meta: {
          requiresAuth: true,
          backButton: false,
        },
        component: () => import('@/views/Account_Transactions')
      },
      {
        path: 'accounts/:accountId/transactions/:transactionId?',
        name: 'Transaction Details',
        meta: {
          requiresAuth: true,
          backButton: true,
        },
        component: () => import('@/views/Transaction')
      },
      {
        path: 'settings',
        name: 'Settings',
        meta: {
          requiresAuth: true,
          backButton: false,
        },
        component: () => import('@/views/Settings')
      },
      {
        path: 'authenticate',
        component: {
          mounted() {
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
