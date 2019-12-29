const routes = [
  {
    path: '/',
    redirect: `/accounts`,
    component: () => import('@/views/Accounts'),
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard/:dashboardId?',
        name: 'Dashboard',
        meta: { title: 'Dashboard' },
        component: Dashboard,
        props: true
      },
      {
        path: 'user',
        name: 'UserProfile',
        meta: { title: 'User Profile' },
        component: UserProfile
      },
      {
        path: 'customer',
        name: 'CustomerProfile',
        meta: { title: 'Customer Profile' },
        component: CustomerProfile
      },
      {
        path: 'permissions',
        name: 'Permissions',
        meta: { title: 'Permissions' },
        component: Permissions
      },
      {
        path: 'search',
        name: 'SearchResults',
        meta: { title: 'Search Results' },
        component: SearchResults
      }
    ]
  },
  {
    path: '/login',
    component: BasicLayout,
    meta: { requiresNoAuth: true },
    children: [
      {
        path: '',
        name: 'Login',
        component: Login
      }
    ]
  },
  {
    path: '/auth/forgot-password',
    component: BasicLayout,
    meta: { requiresNoAuth: true },
    children: [
      {
        path: '',
        name: 'ForgotPassword',
        component: ForgotPassword
      }
    ]
  },

  {
    path: '*',
    redirect: '/page-not-found',
    component: BasicLayout,
    children: [
      {
        path: 'page-not-found',
        name: 'PageNotFound',
        component: PageNotFound
      }
    ]
  }
]

export default routes
