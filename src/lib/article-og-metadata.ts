import { unstable_cache } from 'next/cache'
import type { Metadata } from 'next'
import { getRequestSiteOrigin } from '@/lib/media-proxy'
import { buildArticleOpenGraphImages } from '@/lib/article-share'
import { parseSiteSettingsRows, stringFromMap } from '@/lib/site-settings'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'
const DEFAULT_COMPANY_SLUG = process.env.NEXT_PUBLIC_COMPANY_SLUG || 'riverside-herald'

/**
 * Cookie-free public GET for cached metadata. Must not import next/headers:
 * unstable_cache() forbids cookies(), headers(), and other dynamic request APIs.
 */
async function publicApiGet<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
  const base = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`
  const url = new URL(`${base}${path}`)
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value) url.searchParams.set(key, value)
    }
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Company-Slug': DEFAULT_COMPANY_SLUG,
    },
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`)
  }

  return (await response.json()) as T
}

type ArticleOgRecord = {
  title: string
  excerpt?: string | null
  seo_title?: string | null
  seo_description?: string | null
  published_at?: string | null
  author_name?: string
  featured_media?: {
    file_url?: string | null
    thumbnail_url?: string | null
    thumbnail_width?: number | null
    thumbnail_height?: number | null
    width?: number | null
    height?: number | null
    mime_type?: string | null
  } | null
  social_image?: {
    file_url?: string | null
    thumbnail_url?: string | null
    thumbnail_width?: number | null
    thumbnail_height?: number | null
    width?: number | null
    height?: number | null
    mime_type?: string | null
  } | null
}

async function loadPublishedArticleForOg(slug: string): Promise<ArticleOgRecord | null> {
  const results = await publicApiGet<{ results?: unknown[] } | unknown[]>('/news/articles/', { slug })
  const articles = Array.isArray(results) ? results : (results?.results || [])
  const article = articles[0] as { status?: string; author_name?: string } & ArticleOgRecord | undefined
  if (!article || article.status !== 'published') return null

  return {
    title: article.title,
    excerpt: article.excerpt,
    seo_title: article.seo_title,
    seo_description: article.seo_description,
    published_at: article.published_at,
    author_name: article.author_name,
    featured_media: article.featured_media,
    social_image: article.social_image,
  }
}

export function getCachedPublishedArticleForOg(slug: string): Promise<ArticleOgRecord | null> {
  return unstable_cache(
    () => loadPublishedArticleForOg(slug),
    ['article-og', slug],
    { revalidate: 120, tags: [`article-og-${slug}`] },
  )()
}

async function loadSiteCanonicalOrigin(): Promise<string> {
  try {
    const raw = await publicApiGet<unknown>('/news/site-settings/')
    const map = parseSiteSettingsRows(raw)
    return stringFromMap(map, 'site_canonical_url').replace(/\/$/, '')
  } catch {
    return ''
  }
}

const getCachedSiteCanonicalOrigin = unstable_cache(
  loadSiteCanonicalOrigin,
  ['site-canonical-origin'],
  { revalidate: 3600 },
)

export async function buildArticlePageMetadata(slug: string): Promise<Metadata> {
  const [article, requestSiteOrigin] = await Promise.all([
    getCachedPublishedArticleForOg(slug),
    getRequestSiteOrigin(),
  ])

  if (!article) {
    return { title: 'Article Not Found' }
  }

  const resolvedOrigin = (
    requestSiteOrigin?.replace(/\/$/, '') ||
    (await getCachedSiteCanonicalOrigin())
  ).replace(/\/$/, '')

  const displayTitle = (article.seo_title || article.title || '').trim()
  const ogDescription = (article.seo_description || article.excerpt || '').trim()
  const canonical = resolvedOrigin ? `${resolvedOrigin}/articles/${slug}` : undefined
  const ogImages = buildArticleOpenGraphImages(
    article,
    resolvedOrigin,
    displayTitle || article.title,
  )
  const twitterImages = ogImages.map((image) => image.url)

  return {
    title: displayTitle || article.title,
    description: ogDescription,
    ...(canonical ? { alternates: { canonical } } : {}),
    openGraph: {
      title: displayTitle || article.title,
      description: ogDescription,
      type: 'article',
      ...(canonical ? { url: canonical } : {}),
      images: ogImages,
      publishedTime: article.published_at || undefined,
      authors: [article.author_name || 'Staff Writer'],
    },
    twitter: {
      card: 'summary_large_image',
      title: displayTitle || article.title,
      description: ogDescription,
      images: twitterImages,
    },
  }
}
