import { describe, expect, it } from 'vitest'
import {
  buildArticleOpenGraphImages,
  buildArticleShareImageUrl,
  buildArticleWhatsAppMessage,
} from '@/lib/article-share'
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from '@/lib/social-metadata'

describe('buildArticleWhatsAppMessage', () => {
  it('includes title, excerpt, url, and site name', () => {
    const msg = buildArticleWhatsAppMessage({
      title: 'Local business goes digital',
      excerpt: 'A short summary of the story.',
      pageUrl: 'https://riverside.example/articles/local-business',
      siteName: 'Riverside Herald',
    })
    expect(msg).toContain('Local business goes digital')
    expect(msg).toContain('A short summary of the story.')
    expect(msg).toContain('https://riverside.example/articles/local-business')
    expect(msg).toContain('Read on Riverside Herald')
  })

  it('falls back to seo description when excerpt is empty', () => {
    const msg = buildArticleWhatsAppMessage({
      title: 'Community Event',
      excerpt: '',
      seo_description: 'Join us this Sunday at the market.',
      pageUrl: 'https://riverside.example/articles/community-event',
      siteName: 'Riverside Herald',
    })
    expect(msg).toContain('Community Event')
    expect(msg).toContain('Join us this Sunday at the market.')
  })
})

describe('buildArticleShareImageUrl', () => {
  it('proxies article thumbnail through same-origin /media path', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://riverside.example'
    const url = buildArticleShareImageUrl(
      {
        title: 'Test',
        featured_media: {
          thumbnail_url: '/media/riverside-herald/articles/hero-thumb.jpg',
          file_url: '/media/riverside-herald/articles/hero.jpg',
        },
      },
      'https://riverside.example',
    )
    expect(url).toBe('https://riverside.example/media/riverside-herald/articles/hero-thumb.jpg')
  })
})

describe('buildArticleOpenGraphImages', () => {
  it('includes width, height, type, and secureUrl for proxied thumbnails', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://riverside.example'
    const images = buildArticleOpenGraphImages(
      {
        title: 'Test headline',
        featured_media: {
          thumbnail_url: '/media/riverside-herald/articles/hero-thumb.jpg',
          file_url: '/media/riverside-herald/articles/hero.jpg',
          thumbnail_width: 480,
          thumbnail_height: 320,
          mime_type: 'image/jpeg',
        },
      },
      'https://riverside.example',
      'Test headline',
    )
    expect(images).toHaveLength(1)
    expect(images[0]).toMatchObject({
      width: 480,
      height: 320,
      type: 'image/jpeg',
      alt: 'Test headline',
      secureUrl: 'https://riverside.example/media/riverside-herald/articles/hero-thumb.jpg',
    })
  })

  it('falls back to default OG dimensions when media metadata is missing', () => {
    const images = buildArticleOpenGraphImages(
      {
        title: 'Placeholder story',
        featured_media: {
          thumbnail_url: '/media/riverside-herald/articles/hero-thumb.jpg',
          file_url: '/media/riverside-herald/articles/hero.jpg',
        },
      },
      'https://riverside.example',
      'Placeholder story',
    )
    expect(images[0]).toMatchObject({
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
      type: 'image/jpeg',
    })
  })
})
