import type { Metadata } from 'next'
import { getPublicSiteUrl } from '@/lib/public-site-url'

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

/** Resolve the public https origin for Open Graph URLs without request headers (ISR-safe). */
export function resolveMetadataOrigin(): string {
  const fromEnv = getPublicSiteUrl()
  if (fromEnv) {
    const normalised = /^https?:\/\//i.test(fromEnv) ? fromEnv : `https://${fromEnv}`
    return normalised.replace(/\/$/, '')
  }

  return DEFAULT_SITE_ORIGIN
}
