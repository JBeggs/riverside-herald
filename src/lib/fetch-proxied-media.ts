import {
  mediaProxyUserAgent,
  parseAllowedMediaPath,
  parseAllowedMediaSrc,
} from '@/lib/media-proxy'

const UPSTREAM_TIMEOUT_MS = 15_000

function upstreamFetchHeaders(): HeadersInit {
  return {
    Accept: 'image/*',
    'User-Agent': mediaProxyUserAgent(),
  }
}

function proxyResponseHeaders(upstream: Response, cacheControl: string): Headers {
  const headers = new Headers()
  const contentType = upstream.headers.get('content-type')?.split(';')[0]?.trim()
  headers.set('Content-Type', contentType || 'image/jpeg')
  const length = upstream.headers.get('content-length')
  if (length) headers.set('Content-Length', length)
  headers.set('Cache-Control', cacheControl)
  // Omit Accept-Ranges: WhatsApp's crawler often requests byte ranges and mishandles HTTP 206.
  return headers
}

async function fetchUpstreamMedia(upstreamUrl: URL, method: 'GET' | 'HEAD'): Promise<Response> {
  return fetch(upstreamUrl.toString(), {
    method,
    next: { revalidate: 86_400 },
    headers: upstreamFetchHeaders(),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  })
}

/** Fetch upstream media bytes for API route handlers (streaming). */
export async function GET_fromSrcParam(
  src: string | null,
  cacheControl: string,
): Promise<Response> {
  const upstreamUrl = parseAllowedMediaSrc(src)
  if (!upstreamUrl) {
    return new Response('Bad Request', { status: 400 })
  }

  const upstream = await fetchUpstreamMedia(upstreamUrl, 'GET')
  if (!upstream.ok) {
    console.error(
      `[media-proxy] GET (src) upstream HTTP ${upstream.status} for ${upstreamUrl.pathname}`,
    )
    return new Response('Not Found', { status: upstream.status === 404 ? 404 : 502 })
  }

  return new Response(upstream.body, {
    status: 200,
    headers: proxyResponseHeaders(upstream, cacheControl),
  })
}

/** Lightweight probe for link-preview crawlers (WhatsApp, Facebook, etc.). */
export async function HEAD_fromSrcParam(
  src: string | null,
  cacheControl: string,
): Promise<Response> {
  const upstreamUrl = parseAllowedMediaSrc(src)
  if (!upstreamUrl) {
    return new Response(null, { status: 400 })
  }

  let upstream = await fetchUpstreamMedia(upstreamUrl, 'HEAD')
  if (upstream.status === 405 || upstream.status === 501) {
    upstream = await fetchUpstreamMedia(upstreamUrl, 'GET')
    if (upstream.body) {
      await upstream.arrayBuffer()
    }
  }

  if (!upstream.ok) {
    console.error(
      `[media-proxy] HEAD upstream HTTP ${upstream.status} for ${upstreamUrl.pathname}`,
    )
    return new Response(null, { status: upstream.status === 404 ? 404 : 502 })
  }

  return new Response(null, {
    status: 200,
    headers: proxyResponseHeaders(upstream, cacheControl),
  })
}

/** Path-based proxy: `/media/riverside-herald/articles/foo-thumb.jpg`. */
export async function GET_fromMediaPath(
  pathSegments: string[],
  cacheControl: string,
): Promise<Response> {
  const upstreamUrl = parseAllowedMediaPath(pathSegments)
  if (!upstreamUrl) {
    return new Response('Bad Request', { status: 400 })
  }

  const upstream = await fetchUpstreamMedia(upstreamUrl, 'GET')
  if (!upstream.ok) {
    console.error(
      `[media-proxy] GET upstream HTTP ${upstream.status} for ${upstreamUrl.pathname}`,
    )
    return new Response('Not Found', { status: upstream.status === 404 ? 404 : 502 })
  }

  return new Response(upstream.body, {
    status: 200,
    headers: proxyResponseHeaders(upstream, cacheControl),
  })
}

export async function HEAD_fromMediaPath(
  pathSegments: string[],
  cacheControl: string,
): Promise<Response> {
  const upstreamUrl = parseAllowedMediaPath(pathSegments)
  if (!upstreamUrl) {
    return new Response(null, { status: 400 })
  }

  let upstream = await fetchUpstreamMedia(upstreamUrl, 'HEAD')
  if (upstream.status === 405 || upstream.status === 501) {
    upstream = await fetchUpstreamMedia(upstreamUrl, 'GET')
    if (upstream.body) {
      await upstream.arrayBuffer()
    }
  }

  if (!upstream.ok) {
    console.error(
      `[media-proxy] HEAD upstream HTTP ${upstream.status} for ${upstreamUrl.pathname}`,
    )
    return new Response(null, { status: upstream.status === 404 ? 404 : 502 })
  }

  return new Response(null, {
    status: 200,
    headers: proxyResponseHeaders(upstream, cacheControl),
  })
}