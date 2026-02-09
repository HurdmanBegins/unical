export default defineEventHandler((event) => {
  const url = getRequestURL(event)
  if (url.pathname === '/') {
    return sendRedirect(event, '/login', 302)
  }
})
