import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const cookiesMock = vi.fn(async () => {
  throw new Error('cookies() must not be called during cached article OG metadata resolution')
})

const headersMock = vi.fn(async () => new Headers({ host: 'riverside-herald.vercel.app' }))

vi.mock('next/headers', () => ({
  cookies: () => cookiesMock(),
  headers: () => headersMock(),
}))

vi.mock('next/cache', () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}))

const ARTICLE_SLUG = 'sa-small-businesses-online-card-payments-without-dollar-fees'

const publishedArticle = {
  title: 'How SA Small Businesses Take Card Payments Without Dollar Fees',
  slug: ARTICLE_SLUG,
  status: 'published',
  excerpt: 'A local storefront wired to Yoco changes the maths.',
  seo_title: 'SA Online Card Payments Without Monthly USD Store Fees',
  seo_description: 'Stop chasing EFT proofs on WhatsApp.',
  published_at: '2026-12-27T20:33:22.298221Z',
  author_name: 'Riverside Herald',
  featured_media: {
    file_url: '/media/riverside-herald/articles/hero.jpg',
    thumbnail_url: '/media/riverside-herald/articles/hero-thumb.jpg',
    thumbnail_width: 480,
    thumbnail_height: 320,
    width: 1200,
    height: 800,
    mime_type: 'image/jpeg',
  },
  social_image: null,
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

describe('cached article OG metadata', () => {
  beforeEach(() => {
    cookiesMock.mockClear()
    headersMock.mockClear()
    headersMock.mockImplementation(async () => new Headers({ host: 'riverside-herald.vercel.app' }))
    process.env.NEXT_PUBLIC_SITE_URL = 'https://riverside-herald.vercel.app'
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/news/articles/')) {
          return jsonResponse({ results: [publishedArticle] })
        }
        if (url.includes('/news/site-settings/')) {
          return jsonResponse([
            { key: 'site_canonical_url', value: 'https://riverside-herald.vercel.app', type: 'string' },
          ])
        }
        return jsonResponse({ error: `unexpected ${url}` }, 404)
      }),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('resolves a published article without calling cookies()', async () => {
    const { getCachedPublishedArticleForOg } = await import('@/lib/article-og-metadata')
    const article = await getCachedPublishedArticleForOg(ARTICLE_SLUG)

    expect(article?.title).toBe(publishedArticle.title)
    expect(cookiesMock).not.toHaveBeenCalled()
  })

  it('builds title and Open Graph tags without calling cookies()', async () => {
    const { buildArticlePageMetadata } = await import('@/lib/article-og-metadata')
    const metadata = await buildArticlePageMetadata(ARTICLE_SLUG)

    expect(metadata.title).toBe(publishedArticle.seo_title)
    expect(metadata.openGraph).toMatchObject({
      title: publishedArticle.seo_title,
      description: publishedArticle.seo_description,
      type: 'article',
    })
    const images = metadata.openGraph && 'images' in metadata.openGraph ? metadata.openGraph.images : undefined
    const image = Array.isArray(images) ? images[0] : images
    expect(image).toMatchObject({
      width: 480,
      height: 320,
      type: 'image/jpeg',
    })
    expect(String((image as { url?: string } | undefined)?.url || '')).toContain('/media/riverside-herald/')
    expect((image as { secureUrl?: string } | undefined)?.secureUrl).toContain('https://')
    expect(cookiesMock).not.toHaveBeenCalled()
  })

  it('loads the cached canonical origin without calling cookies()', async () => {
    headersMock.mockImplementation(async () => new Headers({ host: 'localhost:3000' }))
    const { buildArticlePageMetadata } = await import('@/lib/article-og-metadata')
    const metadata = await buildArticlePageMetadata(ARTICLE_SLUG)

    expect(metadata.alternates).toMatchObject({
      canonical: `https://riverside-herald.vercel.app/articles/${ARTICLE_SLUG}`,
    })
    expect(cookiesMock).not.toHaveBeenCalled()
  })

  it('falls back to NEXT_PUBLIC_SITE_URL when site_canonical_url is unset', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.includes('/news/articles/')) {
          return jsonResponse({ results: [publishedArticle] })
        }
        if (url.includes('/news/site-settings/')) {
          return jsonResponse([])
        }
        return jsonResponse({ error: `unexpected ${url}` }, 404)
      }),
    )
    const { buildArticlePageMetadata } = await import('@/lib/article-og-metadata')
    const metadata = await buildArticlePageMetadata(ARTICLE_SLUG)

    expect(metadata.alternates).toMatchObject({
      canonical: `https://riverside-herald.vercel.app/articles/${ARTICLE_SLUG}`,
    })
    const images =
      metadata.openGraph && 'images' in metadata.openGraph ? metadata.openGraph.images : undefined
    const image = Array.isArray(images) ? images[0] : images
    expect(String((image as { url?: string } | undefined)?.url || '')).toContain(
      'https://riverside-herald.vercel.app/media/riverside-herald/articles/hero-thumb.jpg',
    )
  })
})

describe('serverApi public fetches', () => {
  beforeEach(() => {
    cookiesMock.mockClear()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ results: [publishedArticle] })),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('does not call cookies() when skipAuth and skipTenant are set', async () => {
    const { serverApi } = await import('@/lib/api-server')
    await serverApi.get('/news/articles/', {
      slug: ARTICLE_SLUG,
      skipTenant: true,
      skipAuth: true,
    })
    expect(cookiesMock).not.toHaveBeenCalled()
  })
})
