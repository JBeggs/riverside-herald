import {
  ARTICLE_IMAGE_PLACEHOLDER,
  getArticleCardImageUrl,
} from '@/lib/image-utils'
import { absoluteProxyMediaUrl } from '@/lib/media-proxy'
import { getPublicSiteUrl } from '@/lib/public-site-url'
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from '@/lib/social-metadata'

type ArticleMediaLike = {
  file_url?: string | null
  thumbnail_url?: string | null
  thumbnail_width?: number | null
  thumbnail_height?: number | null
  width?: number | null
  height?: number | null
  mime_type?: string | null
}

type ArticleShareInput = {
  title: string
  excerpt?: string | null
  subtitle?: string | null
  seo_description?: string | null
  slug?: string
  social_image?: ArticleMediaLike | null
  featured_media?: ArticleMediaLike | null
}

function pickShareMedia(article: ArticleShareInput): ArticleMediaLike | null {
  return article.social_image || article.featured_media || null
}

export function buildArticleShareImageUrl(
  article: ArticleShareInput,
  siteOrigin?: string | null,
): string {
  const cardUrl = getArticleCardImageUrl(article)
  if (cardUrl === ARTICLE_IMAGE_PLACEHOLDER) {
    const site = (siteOrigin || getPublicSiteUrl() || '').replace(/\/$/, '')
    return site ? `${site}${ARTICLE_IMAGE_PLACEHOLDER}` : ARTICLE_IMAGE_PLACEHOLDER
  }
  return absoluteProxyMediaUrl(cardUrl, siteOrigin)
}

/** Open Graph / Twitter image entry with dimensions crawlers expect. */
export function buildArticleOpenGraphImages(
  article: ArticleShareInput,
  siteOrigin: string | null | undefined,
  alt: string,
) {
  const url = buildArticleShareImageUrl(article, siteOrigin)
  const media = pickShareMedia(article)
  const width = media?.thumbnail_width || media?.width || OG_IMAGE_WIDTH
  const height = media?.thumbnail_height || media?.height || OG_IMAGE_HEIGHT
  const type = (media?.mime_type || 'image/jpeg').split(';')[0]

  return [
    {
      url,
      width,
      height,
      alt,
      type,
      ...(url.startsWith('https://') ? { secureUrl: url as string } : {}),
    },
  ]
}

export function buildArticleWhatsAppMessage(input: {
  title: string
  excerpt?: string | null
  subtitle?: string | null
  seo_description?: string | null
  pageUrl: string
  siteName?: string
}): string {
  const { title, pageUrl, siteName = 'Riverside Herald' } = input
  const blurb = (input.excerpt || input.seo_description || input.subtitle || '')
    .replace(/\s+/g, ' ')
    .trim()

  return [
    title,
    blurb,
    pageUrl,
    siteName ? `Read on ${siteName}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')
}
