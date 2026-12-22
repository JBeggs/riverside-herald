import { describe, expect, it } from 'vitest'
import {
  BUSINESSES_OG_IMAGE_ALT,
  BUSINESSES_OG_IMAGE_PATH,
  DEFAULT_OG_IMAGE_ALT,
  DEFAULT_OG_IMAGE_PATH,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  absoluteSiteUrl,
  buildSocialMetadata,
} from '@/lib/social-metadata'

describe('absoluteSiteUrl', () => {
  it('joins origin and path without duplicating slashes', () => {
    expect(absoluteSiteUrl('https://riverside.example/', '/og-default.jpg')).toBe(
      'https://riverside.example/og-default.jpg',
    )
  })

  it('leaves absolute image URLs unchanged', () => {
    expect(absoluteSiteUrl('https://riverside.example', 'https://cdn.example/card.jpg')).toBe(
      'https://cdn.example/card.jpg',
    )
  })
})

describe('buildSocialMetadata', () => {
  it('emits absolute default Open Graph and Twitter image tags', () => {
    const metadata = buildSocialMetadata({
      origin: 'https://riverside-herald.vercel.app',
      title: 'Riverside Herald | Local news',
      description: 'Stay informed with local news and community updates',
      imageAlt: DEFAULT_OG_IMAGE_ALT,
    })

    expect(metadata.metadataBase?.toString()).toBe('https://riverside-herald.vercel.app/')
    expect(metadata.openGraph).toMatchObject({
      title: 'Riverside Herald | Local news',
      type: 'website',
      images: [
        {
          url: 'https://riverside-herald.vercel.app/og-default.jpg',
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
          alt: DEFAULT_OG_IMAGE_ALT,
          type: 'image/jpeg',
        },
      ],
    })
    expect(metadata.twitter).toMatchObject({
      card: 'summary_large_image',
      images: ['https://riverside-herald.vercel.app/og-default.jpg'],
    })
    expect(DEFAULT_OG_IMAGE_PATH).toBe('/og-default.jpg')
  })

  it('uses the directory image and copy for the businesses listing', () => {
    const metadata = buildSocialMetadata({
      origin: 'https://riverside-herald.vercel.app',
      title: 'Riverside Herald Local Business Directory for Broederstroom, Hartbeespoort & Brits',
      description:
        'Find local businesses in Broederstroom, Hartbeespoort and Brits. Discover services, read reviews, and support local entrepreneurs.',
      imagePath: BUSINESSES_OG_IMAGE_PATH,
      imageAlt: BUSINESSES_OG_IMAGE_ALT,
      url: 'https://riverside-herald.vercel.app/businesses',
    })

    expect(metadata.openGraph).toMatchObject({
      url: 'https://riverside-herald.vercel.app/businesses',
      images: [
        {
          url: 'https://riverside-herald.vercel.app/og-businesses.jpg',
          alt: BUSINESSES_OG_IMAGE_ALT,
        },
      ],
    })
    expect(metadata.twitter).toMatchObject({
      card: 'summary_large_image',
      images: ['https://riverside-herald.vercel.app/og-businesses.jpg'],
    })
  })
})
