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
          requiresAuth: true
        },
        component: () => import('@/views/Accounts')
      },
      {
        path: 'accounts/:id',
        name: 'Accounts',
        meta: {
          requiresAuth: true
        },
        component: () => import('@/views/Account_Transactions')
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
  }
]

export default routes
