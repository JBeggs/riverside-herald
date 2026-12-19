import { mapMediaForCard } from '@/lib/image-utils'
import { resolveReadingTimeMinutes } from '@/lib/articles-archive'
import { sortArticlesByPublishedAtDesc } from '@/lib/date-utils'

export const HOME_HERO_LIMIT = 6
export const HOME_FRESHNESS_DAYS = 30

export const HOME_CATEGORY_SPOTLIGHTS = [
  { slug: 'local-news', label: 'Local News' },
  { slug: 'world-news', label: 'World News' },
  { slug: 'politics', label: 'Politics' },
  { slug: 'technology', label: 'Technology' },
  { slug: 'science', label: 'Science' },
  { slug: 'sports', label: 'Sport' },
  { slug: 'business', label: 'Business' },
] as const

export type HomepageMedia = {
  file_url: string
  thumbnail_url?: string
  alt_text: string
}

export type HomepageArticle = {
  id: string
  title: string
  slug: string
  subtitle?: string
  excerpt: string
  content: string
  published_at: string
  status?: string
  is_breaking_news: boolean
  is_trending: boolean
  is_featured: boolean
  location_name?: string
  read_time_minutes?: number
  views: number
  featured_media?: HomepageMedia
  author_name: string
  category?: {
    name: string
    slug: string
    color: string
  }
}

type MediaLike = {
  file_url?: string | null
  thumbnail_url?: string | null
  alt_text?: string | null
  url?: string | null
  image_url?: string | null
  media?: MediaLike | null
}

function asMedia(value: unknown): MediaLike | null {
  if (!value || typeof value !== 'object') return null
  return value as MediaLike
}

function mediaUrl(media: MediaLike | null | undefined): string {
  if (!media) return ''
  return String(media.file_url || media.url || media.image_url || '').trim()
}

function normalizeMedia(media: MediaLike | null | undefined): MediaLike | undefined {
  const url = mediaUrl(media)
  if (!media || !url) return undefined
  return {
    file_url: url,
    thumbnail_url: media.thumbnail_url,
    alt_text: media.alt_text,
  }
}

function firstMediaFromCollection(collection: unknown): MediaLike | null {
  if (!Array.isArray(collection)) return null
  for (const item of collection) {
    const row = asMedia(item)
    if (!row) continue
    const nested = normalizeMedia(asMedia(row.media))
    if (nested) return nested
    const direct = normalizeMedia(row)
    if (direct) return direct
  }
  return null
}

/** Resolve photography from list/detail payloads (`featured_media`, URL fields, galleries). */
export function pickArticleMedia(article: Record<string, unknown> | null | undefined): MediaLike | undefined {
  if (!article) return undefined
  const featured = normalizeMedia(asMedia(article.featured_media))
  if (featured) return featured

  const directUrl = String(article.featured_image_url || article.image_url || '').trim()
  if (directUrl) {
    return { file_url: directUrl, alt_text: String(article.title || '') }
  }

  for (const key of ['media', 'images', 'article_media', 'gallery'] as const) {
    const found = firstMediaFromCollection(article[key])
    if (found) return found
  }
  return undefined
}

export function articleHasPhoto(article: { featured_media?: { file_url?: string | null } | null } | null | undefined): boolean {
  return Boolean(article?.featured_media?.file_url?.trim())
}

export function mapHomepageArticle(article: any): HomepageArticle {
  const media = pickArticleMedia(article)
  const mapped = mapMediaForCard(
    media
      ? {
          file_url: mediaUrl(media),
          thumbnail_url: media.thumbnail_url,
          alt_text: media.alt_text,
        }
      : undefined,
    article?.title || 'Article image',
  )

  return {
    id: String(article.id),
    title: String(article.title || ''),
    slug: String(article.slug || ''),
    subtitle: String(article.subtitle ?? '').trim(),
    excerpt: article.excerpt || '',
    content: article.content || '',
    published_at: article.published_at,
    status: article.status,
    is_breaking_news: Boolean(article.is_breaking_news),
    is_trending: Boolean(article.is_trending),
    is_featured: Boolean(article.is_featured) || article.status === 'featured',
    location_name: article.location_name,
    read_time_minutes:
      typeof article.read_time_minutes === 'number' && article.read_time_minutes > 0
        ? article.read_time_minutes
        : article.content
          ? resolveReadingTimeMinutes(article.read_time_minutes, article.content)
          : undefined,
    views: article.views || 0,
    featured_media: mapped,
    author_name: article.author_name || 'Staff Writer',
    category: article.category
      ? {
          name: article.category.name,
          slug: article.category.slug,
          color: article.category.color,
        }
      : undefined,
  }
}

function publishedTime(article: { published_at?: string | null }): number {
  const t = article.published_at ? Date.parse(article.published_at) : Number.NEGATIVE_INFINITY
  return Number.isNaN(t) ? Number.NEGATIVE_INFINITY : t
}

function ageInDays(article: { published_at?: string | null }, now = Date.now()): number {
  const t = publishedTime(article)
  if (!Number.isFinite(t) || t === Number.NEGATIVE_INFINITY) return Number.POSITIVE_INFINITY
  return Math.max(0, (now - t) / 86_400_000)
}

/**
 * Rank homepage candidates so fresh photo stories lead.
 * Stale featured posts cannot outrank newer illustrated reporting.
 */
export function compareHomepageStories(
  a: HomepageArticle,
  b: HomepageArticle,
  now = Date.now(),
): number {
  const bucket = (article: HomepageArticle) => {
    const fresh = ageInDays(article, now) <= HOME_FRESHNESS_DAYS
    const photo = articleHasPhoto(article)
    if (fresh && photo) return 0
    if (fresh) return 1
    if (photo) return 2
    return 3
  }
  const bucketDiff = bucket(a) - bucket(b)
  if (bucketDiff) return bucketDiff
  const timeDiff = publishedTime(b) - publishedTime(a)
  if (timeDiff) return timeDiff
  return Number(b.is_featured) - Number(a.is_featured)
}

export function selectHomepageHeroArticles(
  articles: HomepageArticle[],
  limit = HOME_HERO_LIMIT,
  now = Date.now(),
): HomepageArticle[] {
  return [...articles]
    .filter((article) => article.id && article.slug && article.title)
    .sort((a, b) => compareHomepageStories(a, b, now))
    .slice(0, limit)
}

export function selectLatestArticles(
  articles: HomepageArticle[],
  excludeIds: Set<string>,
  limit = 6,
  now = Date.now(),
): HomepageArticle[] {
  return [...articles]
    .filter((article) => !excludeIds.has(article.id))
    .sort((a, b) => compareHomepageStories(a, b, now))
    .slice(0, limit)
}

export function selectTrendingArticles(articles: HomepageArticle[], limit = 5, now = Date.now()): HomepageArticle[] {
  const flagged = sortArticlesByPublishedAtDesc(articles.filter((article) => article.is_trending))
  const freshFlagged = flagged.filter((article) => ageInDays(article, now) <= HOME_FRESHNESS_DAYS)
  if (freshFlagged.length > 0) return freshFlagged.slice(0, limit)

  return [...articles]
    .sort((a, b) => {
      const viewDiff = (b.views || 0) - (a.views || 0)
      if (viewDiff) return viewDiff
      return compareHomepageStories(a, b, now)
    })
    .slice(0, limit)
}

export function groupArticlesByCategory(articles: HomepageArticle[]): Record<string, HomepageArticle[]> {
  const groups: Record<string, HomepageArticle[]> = {}
  for (const article of sortArticlesByPublishedAtDesc(articles)) {
    const slug = article.category?.slug
    if (!slug) continue
    if (!groups[slug]) groups[slug] = []
    groups[slug].push(article)
  }
  return groups
}

export function categoryDisplayName(slug: string, fallback?: string): string {
  const match = HOME_CATEGORY_SPOTLIGHTS.find((item) => item.slug === slug)
  if (match) return match.label
  const raw = (fallback || slug).trim()
  return raw.replace(/\b\w/g, (ch) => ch.toUpperCase())
}

export function dedupeArticlesById<T extends { id?: string }>(articles: T[]): T[] {
  const seen = new Set<string>()
  const out: T[] = []
  for (const article of articles) {
    const id = article?.id
    if (!id || seen.has(id)) continue
    seen.add(id)
    out.push(article)
  }
  return out
}
