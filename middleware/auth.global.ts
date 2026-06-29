// middleware/auth.global.ts
export default defineNuxtRouteMiddleware((to) => {
  if (import.meta.server) return

  const publicPaths = ['/login', '/register', '/forgot-password', '/reset-password', '/health']
  if (publicPaths.some(p => to.path === p || to.path.startsWith(p + '/'))) return

  const token = localStorage.getItem('access_token')
  if (!token) return navigateTo('/login')
})
