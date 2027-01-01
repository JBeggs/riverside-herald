import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  GET_fromMediaPath,
  GET_fromSrcParam,
  HEAD_fromMediaPath,
  HEAD_fromSrcParam,
} from '@/lib/fetch-proxied-media'
import {
  getBackendOrigin,
  getMediaTenantPrefix,
  MEDIA_PROXY_ACCEPT_RANGES,
  MEDIA_PROXY_CACHE_PAGE,
} from '@/lib/media-proxy'

const ALLOWED_SRC = `${getBackendOrigin()}/media/riverside-herald/articles/sample-thumb.jpg`

describe('fetch-proxied-media', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init?: RequestInit) => {
        const method = init?.method || 'GET'
        if (method === 'HEAD') {
          return new Response(null, {
            status: 200,
            headers: {
              'content-type': 'image/jpeg',
              'content-length': '12345',
            },
          })
        }
        return new Response(new Uint8Array([1, 2, 3]), {
          status: 200,
          headers: {
            'content-type': 'image/jpeg',
            'content-length': '3',
          },
        })
      }),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('rejects invalid src parameters', async () => {
    const res = await GET_fromSrcParam('https://evil.example/photo.jpg', MEDIA_PROXY_CACHE_PAGE)
    expect(res.status).toBe(400)
  })

  it('streams GET bodies and forwards cache and length headers', async () => {
    const res = await GET_fromSrcParam(ALLOWED_SRC, MEDIA_PROXY_CACHE_PAGE)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('image/jpeg')
    expect(res.headers.get('Content-Length')).toBe('3')
    expect(res.headers.get('Cache-Control')).toBe(MEDIA_PROXY_CACHE_PAGE)
    expect(res.headers.get('Accept-Ranges')).toBe(MEDIA_PROXY_ACCEPT_RANGES)
    const bytes = new Uint8Array(await res.arrayBuffer())
    expect(bytes).toEqual(new Uint8Array([1, 2, 3]))
  })

  it('answers HEAD without a body and preserves content-length', async () => {
    const res = await HEAD_fromSrcParam(ALLOWED_SRC, MEDIA_PROXY_CACHE_PAGE)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('image/jpeg')
    expect(res.headers.get('Content-Length')).toBe('12345')
    expect(res.body).toBeNull()
  })

  it('proxies GET by /media path segments', async () => {
    const tenant = getMediaTenantPrefix()
    const res = await GET_fromMediaPath(
      [tenant, 'articles', 'sample-thumb.jpg'],
      MEDIA_PROXY_CACHE_PAGE,
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('image/jpeg')
    expect(res.headers.get('Accept-Ranges')).toBe(MEDIA_PROXY_ACCEPT_RANGES)
  })

  it('returns 403 for other-tenant /media paths without calling upstream', async () => {
    const fetchMock = vi.mocked(globalThis.fetch)
    const res = await GET_fromMediaPath(
      ['other-tenant', 'secret.jpg'],
      MEDIA_PROXY_CACHE_PAGE,
    )
    expect(res.status).toBe(403)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('proxies HEAD by /media path segments', async () => {
    const tenant = getMediaTenantPrefix()
    const res = await HEAD_fromMediaPath(
      [tenant, 'articles', 'sample-thumb.jpg'],
      MEDIA_PROXY_CACHE_PAGE,
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Length')).toBe('12345')
    expect(res.body).toBeNull()
  })
})