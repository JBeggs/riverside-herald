import {
  MEDIA_PROXY_ACCEPT_RANGES,
  mediaProxyUserAgent,
  resolveMediaPathSegments,
  resolveMediaSrc,
  type MediaPathResolution,
} from '@/lib/media-proxy'

const UPSTREAM_TIMEOUT_MS = 15_000

function upstreamFetchHeaders(): HeadersInit {
  return {
    Accept: 'image/*',
    'User-Agent': mediaProxyUserAgent(),
  }
}

function proxyResponseHeaders(upstream: Response, cacheControl: string, bodyByteLength?: number): Headers {
  const headers = new Headers()
  const contentType = upstream.headers.get('content-type')?.split(';')[0]?.trim()
  headers.set('Content-Type', contentType || 'image/jpeg')
  if (bodyByteLength !== undefined) {
    headers.set('Content-Length', String(bodyByteLength))
  } else {
    const length = upstream.headers.get('content-length')
    if (length) headers.set('Content-Length', length)
  }
  headers.set('Cache-Control', cacheControl)
  headers.set('Accept-Ranges', MEDIA_PROXY_ACCEPT_RANGES)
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

function rejectionResponse(resolution: MediaPathResolution, head: boolean): Response | null {
  if (resolution.kind === 'invalid') {
    return new Response(head ? null : 'Bad Request', { status: 400 })
  }
  if (resolution.kind === 'forbidden') {
    return new Response(head ? null : 'Forbidden', { status: 403 })
  }
  return null
}

/** Fetch upstream media bytes for API route handlers (buffered full body, no 206). */
export async function GET_fromSrcParam(
  src: string | null,
  cacheControl: string,
): Promise<Response> {
  const resolution = resolveMediaSrc(src)
  if (resolution.kind !== 'ok') return rejectionResponse(resolution, false)!
  const { upstreamUrl } = resolution

  const upstream = await fetchUpstreamMedia(upstreamUrl, 'GET')
  if (!upstream.ok) {
    console.error(
      `[media-proxy] GET (src) upstream HTTP ${upstream.status} for ${upstreamUrl.pathname}`,
    )
    return new Response('Not Found', { status: upstream.status === 404 ? 404 : 502 })
  }

  const body = await upstream.arrayBuffer()
  return new Response(body, {
    status: 200,
    headers: proxyResponseHeaders(upstream, cacheControl, body.byteLength),
  })
}

/** Lightweight probe for link-preview crawlers (WhatsApp, Facebook, etc.). */
export async function HEAD_fromSrcParam(
  src: string | null,
  cacheControl: string,
): Promise<Response> {
  const resolution = resolveMediaSrc(src)
  if (resolution.kind !== 'ok') return rejectionResponse(resolution, true)!
  const { upstreamUrl } = resolution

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
  const resolution = resolveMediaPathSegments(pathSegments)
  if (resolution.kind !== 'ok') return rejectionResponse(resolution, false)!
  const { upstreamUrl } = resolution

  const upstream = await fetchUpstreamMedia(upstreamUrl, 'GET')
  if (!upstream.ok) {
    console.error(
      `[media-proxy] GET upstream HTTP ${upstream.status} for ${upstreamUrl.pathname}`,
    )
    return new Response('Not Found', { status: upstream.status === 404 ? 404 : 502 })
  }

  const body = await upstream.arrayBuffer()
  return new Response(body, {
    status: 200,
    headers: proxyResponseHeaders(upstream, cacheControl, body.byteLength),
  })
}

export async function HEAD_fromMediaPath(
  pathSegments: string[],
  cacheControl: string,
): Promise<Response> {
  const resolution = resolveMediaPathSegments(pathSegments)
  if (resolution.kind !== 'ok') return rejectionResponse(resolution, true)!
  const { upstreamUrl } = resolution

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