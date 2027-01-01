import { describe, expect, it } from 'vitest'
import {
  absoluteProxyMediaUrl,
  getBackendMediaHostname,
  getBackendOrigin,
  parseAllowedMediaPath,
  parseAllowedMediaSrc,
  proxyMediaUrl,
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
    expect(parseAllowedMediaPath(['..', 'etc', 'passwd'])).toBeNull()
    expect(parseAllowedMediaPath(['riverside-herald', '..', 'secret.jpg'])).toBeNull()
  })

  it('accepts valid backend media paths', () => {
    const url = parseAllowedMediaPath(['riverside-herald', 'articles', 'hero-thumb.jpg'])
    expect(url?.pathname).toBe('/media/riverside-herald/articles/hero-thumb.jpg')
    expect(url?.hostname).toBe(getBackendMediaHostname())
  })

  it('still validates query-string src URLs for legacy /api/media', () => {
    const src = `${getBackendOrigin()}/media/riverside-herald/articles/legacy.jpg`
    expect(parseAllowedMediaSrc(src)?.pathname).toBe('/media/riverside-herald/articles/legacy.jpg')
    expect(parseAllowedMediaSrc('https://evil.example/photo.jpg')).toBeNull()
  })
})