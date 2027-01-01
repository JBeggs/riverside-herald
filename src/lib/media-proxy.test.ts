import { describe, expect, it } from 'vitest'
import {
  absoluteProxyMediaUrl,
  getBackendMediaHostname,
  getBackendOrigin,
  getMediaTenantPrefix,
  parseAllowedMediaPath,
  parseAllowedMediaSrc,
  proxyMediaUrl,
  resolveMediaPathSegments,
  resolveMediaSrc,
} from '@/lib/media-proxy'

describe('media proxy paths', () => {
  it('maps backend media to same-origin /media paths ending in .jpg', () => {
    const absolute = `${getBackendOrigin()}/media/riverside-herald/articles/sample-thumb.jpg`
    expect(proxyMediaUrl(absolute)).toBe('/media/riverside-herald/articles/sample-thumb.jpg')
    expect(absoluteProxyMediaUrl(absolute, 'https://riverside.example')).toBe(
      'https://riverside.example/media/riverside-herald/articles/sample-thumb.jpg',
    )
  })

  it('rejects open redirects in path segments', () => {
    expect(resolveMediaPathSegments(['..', 'etc', 'passwd']).kind).toBe('invalid')
    expect(resolveMediaPathSegments(['riverside-herald', '..', 'secret.jpg']).kind).toBe('invalid')
    expect(parseAllowedMediaPath(['..', 'etc', 'passwd'])).toBeNull()
  })

  it('accepts valid backend media paths for the tenant prefix', () => {
    const tenant = getMediaTenantPrefix()
    const url = parseAllowedMediaPath([tenant, 'articles', 'hero-thumb.jpg'])
    expect(url?.pathname).toBe(`/media/${tenant}/articles/hero-thumb.jpg`)
    expect(url?.hostname).toBe(getBackendMediaHostname())
  })

  it('returns forbidden for other tenant prefixes without upstream access', () => {
    expect(resolveMediaPathSegments(['other-tenant', 'secret.jpg']).kind).toBe('forbidden')
    const src = `${getBackendOrigin()}/media/other-tenant/secret.jpg`
    expect(resolveMediaSrc(src).kind).toBe('forbidden')
    expect(parseAllowedMediaPath(['other-tenant', 'secret.jpg'])).toBeNull()
  })

  it('still validates query-string src URLs for legacy /api/media when tenant matches', () => {
    const src = `${getBackendOrigin()}/media/riverside-herald/articles/legacy.jpg`
    expect(parseAllowedMediaSrc(src)?.pathname).toBe('/media/riverside-herald/articles/legacy.jpg')
    expect(resolveMediaSrc('https://evil.example/photo.jpg').kind).toBe('invalid')
  })
})