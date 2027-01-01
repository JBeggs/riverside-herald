import { NextRequest } from 'next/server'
import { GET_fromMediaPath, HEAD_fromMediaPath } from '@/lib/fetch-proxied-media'
import { MEDIA_PROXY_CACHE_PAGE } from '@/lib/media-proxy'

export const revalidate = 86_400

type RouteContext = { params: Promise<{ path: string[] }> }

/** Same-origin `/media/**` proxy with a `.jpg` (etc.) URL path for link-preview crawlers. */
export async function GET(_request: NextRequest, context: RouteContext) {
  const { path } = await context.params
  return GET_fromMediaPath(path, MEDIA_PROXY_CACHE_PAGE)
}

export async function HEAD(_request: NextRequest, context: RouteContext) {
  const { path } = await context.params
  return HEAD_fromMediaPath(path, MEDIA_PROXY_CACHE_PAGE)
}