const routes = [
  {
    path: '/',
    component: () => import('@/views/Home'),
    meta: {
      requiresAuth: true
    },
    children: [],
  },
  {
    path: '/login',
    component: () => import('@/views/Login')
  }
]

export default routes
