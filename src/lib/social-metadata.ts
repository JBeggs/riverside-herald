import type { Metadata } from 'next'
import { getPublicSiteUrl } from '@/lib/public-site-url'
import { getRequestSiteOrigin } from '@/lib/media-proxy'

export const DEFAULT_SITE_ORIGIN = 'https://riverside-herald.vercel.app'
export const OG_IMAGE_WIDTH = 1200
export const OG_IMAGE_HEIGHT = 630
export const DEFAULT_OG_IMAGE_PATH = '/og-default.jpg'
export const BUSINESSES_OG_IMAGE_PATH = '/og-businesses.jpg'
export const DEFAULT_OG_IMAGE_ALT = 'Riverside Herald — local news from Hartbeespoort'
export const BUSINESSES_OG_IMAGE_ALT =
  'Riverside Herald local business directory for Broederstroom, Hartbeespoort and Brits'

export function absoluteSiteUrl(origin: string, path: string): string {
  const base = origin.replace(/\/$/, '')
  if (/^https?:\/\//i.test(path)) return path
  const suffix = path.startsWith('/') ? path : `/${path}`
  return `${base}${suffix}`
}

export function buildSocialMetadata(options: {
  origin: string
  title: string
  description: string
  imagePath?: string
  imageAlt: string
  url?: string
  type?: 'website' | 'article'
}): Pick<Metadata, 'metadataBase' | 'openGraph' | 'twitter'> {
  const origin = options.origin.replace(/\/$/, '')
  const imageUrl = absoluteSiteUrl(origin, options.imagePath || DEFAULT_OG_IMAGE_PATH)

  return {
    metadataBase: new URL(origin),
    openGraph: {
      title: options.title,
      description: options.description,
      type: options.type || 'website',
      ...(options.url ? { url: options.url } : {}),
      images: [
        {
          url: imageUrl,
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          alt: options.imageAlt,
          type: 'image/jpeg',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: options.title,
      description: options.description,
      images: [imageUrl],
    },
  }
}

/** Resolve the public https origin used in crawler-visible Open Graph URLs. */
export async function resolveMetadataOrigin(): Promise<string> {
  const requestOrigin = await getRequestSiteOrigin()
  if (requestOrigin) return requestOrigin.replace(/\/$/, '')

  try {
    const { headers } = await import('next/headers')
    const h = await headers()
    const host = (h.get('x-forwarded-host') || h.get('host') || '')
      .split(',')[0]
      ?.trim()
    if (host) {
      const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1')
      return `${isLocal ? 'http' : 'https'}://${host}`
    }
  } catch {
    // Static or edge contexts where headers are unavailable.
  }

  const fromEnv = getPublicSiteUrl()
  if (fromEnv) {
    return /^https?:\/\//i.test(fromEnv) ? fromEnv : `https://${fromEnv}`
  }

  return DEFAULT_SITE_ORIGIN
}
