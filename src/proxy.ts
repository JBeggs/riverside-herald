import { NextResponse, type NextRequest } from 'next/server'

/**
 * Proxy for route protection (Next.js 16+).
 * JWT token validation is handled client-side via AuthContext.
 * This proxy only handles route-based redirects.
 */
export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  if (pathname.startsWith('/media/') || pathname === '/api/media') {
    const requestHeaders = new Headers(request.headers)
    requestHeaders.delete('range')
    requestHeaders.delete('if-range')
    requestHeaders.set('x-pathname', pathname)
    return NextResponse.next({ request: { headers: requestHeaders } })
  }

  // Block image files and other static assets from being routed as pages
  const staticFileExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.pdf', '.css', '.js', '.ico', '.woff', '.woff2', '.ttf', '.eot']
  const isStaticFile = staticFileExtensions.some(ext => pathname.toLowerCase().endsWith(ext))

  if (isStaticFile) {
    return new NextResponse(null, { status: 404 })
  }

  // Protected routes - require authentication
  const protectedPaths = ['/admin', '/profile', '/dashboard']
  const isProtectedPath = protectedPaths.some(path =>
    pathname.startsWith(path)
  )

  // Redirect to login when accessing protected route without auth (no blank UI)
  if (isProtectedPath) {
    const authToken =
      request.cookies.get('auth_token')?.value ||
      request.headers.get('authorization')?.replace('Bearer ', '')
    if (!authToken) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('next', pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-pathname', pathname)
  return NextResponse.next({ request: { headers: requestHeaders } })
}

export const config = {
  matcher: [
    '/media/:path*',
    '/api/media',
    '/((?!_next/static|_next/image|favicon.ico|favicon.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|pdf|css|js|ico|woff|woff2|ttf|eot)$).*)',
  ],
}
