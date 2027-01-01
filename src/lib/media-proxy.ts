/**
 * Same-origin proxy for Django /media/* assets (share sheet + edge cache).
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api'

/** Advertised on proxied image responses so caches do not serve HTTP 206 to WhatsApp. */
export const MEDIA_PROXY_ACCEPT_RANGES = 'none'

export type MediaPathResolution =
  | { kind: 'ok'; upstreamUrl: URL }
  | { kind: 'forbidden' }
  | { kind: 'invalid' }

/** First path segment under `/media/` for this site (matches Django tenant storage). */
export function getMediaTenantPrefix(): string {
  return (process.env.NEXT_PUBLIC_COMPANY_SLUG || 'riverside-herald').replace(
    /[^a-zA-Z0-9._-]+/g,
    '-',
  )
}

export function pathnameUnderTenantMedia(pathname: string): boolean {
  const tenant = getMediaTenantPrefix()
  return pathname === `/media/${tenant}` || pathname.startsWith(`/media/${tenant}/`)
}

function backendMediaUrlFromPathname(pathname: string): URL | null {
  if (!pathname.startsWith('/media/')) return null
  try {
    const upstreamUrl = new URL(pathname, getBackendOrigin())
    if (upstreamUrl.hostname !== getBackendMediaHostname()) return null
    return upstreamUrl
  } catch {
    return null
  }
}

export function getBackendMediaHostname(): string {
  try {
    return new URL(API_BASE_URL).hostname
  } catch {
    return '3pillars.pythonanywhere.com'
  }
}

export function getBackendOrigin(): string {
  try {
    const url = new URL(API_BASE_URL)
    return `${url.protocol}//${url.host}`
  } catch {
    return 'https://3pillars.pythonanywhere.com'
  }
}

export function getPublicSiteOrigin(): string | null {
  let raw = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/$/, '')
  if (!raw && process.env.VERCEL_URL) {
    raw = process.env.VERCEL_URL.replace(/^https?:\/\//, '').replace(/\/$/, '')
  }
  if (!raw) return null
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`
  return raw.replace(/\/$/, '')
}

/** Prefer the current request host (custom domain) over build-time env vars for OG/share URLs. */
export async function getRequestSiteOrigin(): Promise<string | null> {
  try {
    const { headers } = await import('next/headers')
    const h = await headers()
    const host = (h.get('x-forwarded-host') || h.get('host') || '')
      .split(',')[0]
      ?.trim()
    if (host && !host.startsWith('localhost') && !host.startsWith('127.0.0.1')) {
      return `https://${host}`
    }
  } catch {
    // Static or edge contexts where headers are unavailable.
  }
  return getPublicSiteOrigin()
}

export function resolveMediaSrc(src: string | null): MediaPathResolution {
  if (!src || src.length > 2048) return { kind: 'invalid' }
  let upstreamUrl: URL
  try {
    upstreamUrl = new URL(src)
  } catch {
    return { kind: 'invalid' }
  }
  if (upstreamUrl.hostname !== getBackendMediaHostname()) return { kind: 'invalid' }
  if (!upstreamUrl.pathname.startsWith('/media/')) return { kind: 'invalid' }
  if (!pathnameUnderTenantMedia(upstreamUrl.pathname)) return { kind: 'forbidden' }
  return { kind: 'ok', upstreamUrl }
}

export function resolveMediaPathSegments(segments: string[]): MediaPathResolution {
  if (!segments.length) return { kind: 'invalid' }
  if (segments.some((part) => !part || part === '.' || part === '..' || part.includes('\\'))) {
    return { kind: 'invalid' }
  }
  const pathname = `/media/${segments.join('/')}`
  const upstreamUrl = backendMediaUrlFromPathname(pathname)
  if (!upstreamUrl) return { kind: 'invalid' }
  if (!pathnameUnderTenantMedia(pathname)) return { kind: 'forbidden' }
  return { kind: 'ok', upstreamUrl }
}

/** Validate upstream media URL for proxy routes (open-redirect safe). */
export function parseAllowedMediaSrc(src: string | null): URL | null {
  const resolution = resolveMediaSrc(src)
  return resolution.kind === 'ok' ? resolution.upstreamUrl : null
}

/** Validate path segments for `/media/[...path]` (no traversal, tenant-scoped). */
export function parseAllowedMediaPath(segments: string[]): URL | null {
  const resolution = resolveMediaPathSegments(segments)
  return resolution.kind === 'ok' ? resolution.upstreamUrl : null
}

export function isProxiableMediaUrl(url: string): boolean {
  if (!url || url.startsWith('data:')) return false
  if (url.startsWith('/images/') || url.startsWith('/image-')) return false
  try {
    const absolute = url.startsWith('http') ? url : `${getBackendOrigin()}${url.startsWith('/') ? url : `/${url}`}`
    const parsed = new URL(absolute)
    return (
      parsed.hostname === getBackendMediaHostname() &&
      pathnameUnderTenantMedia(parsed.pathname)
    )
  } catch {
    return false
  }
}

/**
 * Same-origin path for backend media. Ends with a real file extension (e.g. `.jpg`)
 * so link-preview crawlers (WhatsApp) accept og:image URLs.
 */
export function proxyMediaUrl(absoluteUrl: string): string {
  if (!absoluteUrl || !isProxiableMediaUrl(absoluteUrl)) return absoluteUrl
  let mediaUrl = absoluteUrl
  if (!mediaUrl.startsWith('http')) {
    mediaUrl = `${getBackendOrigin()}${mediaUrl.startsWith('/') ? mediaUrl : `/${mediaUrl}`}`
  }
  try {
    const parsed = new URL(mediaUrl)
    if (
      parsed.hostname !== getBackendMediaHostname() ||
      !pathnameUnderTenantMedia(parsed.pathname)
    ) {
      return absoluteUrl
    }
    return parsed.pathname
  } catch {
    return absoluteUrl
  }
}

/** Legacy query-string proxy URL (old shared links). */
export function legacyQueryProxyMediaUrl(absoluteUrl: string): string {
  if (!absoluteUrl || !isProxiableMediaUrl(absoluteUrl)) return absoluteUrl
  let mediaUrl = absoluteUrl
  if (!mediaUrl.startsWith('http')) {
    mediaUrl = `${getBackendOrigin()}${mediaUrl.startsWith('/') ? mediaUrl : `/${mediaUrl}`}`
  }
  return `/api/media?src=${encodeURIComponent(mediaUrl)}`
}

/** Absolute proxied URL for share / metadata. */
export function absoluteProxyMediaUrl(absoluteUrl: string, siteOrigin?: string | null): string {
  const relative = proxyMediaUrl(absoluteUrl)
  if (!relative.startsWith('/media/')) return relative
  const site = (siteOrigin || getPublicSiteOrigin() || '').replace(/\/$/, '')
  if (!site) return absoluteUrl
  return `${site}${relative}`
}

/** Browser may cache; CDN must revalidate so Vercel does not serve HTTP 206 byte ranges from edge cache. */
export const MEDIA_PROXY_CACHE_PAGE =
  'public, max-age=604800, s-maxage=0, must-revalidate'

export function mediaProxyUserAgent(): string {
  const slug = getMediaTenantPrefix()
  return (
    process.env.MEDIA_PROXY_USER_AGENT?.trim() ||
    `${slug}-MediaProxy/1.0`
  )
}
