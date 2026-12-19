import { describe, expect, it } from 'vitest'
import {
  articleHasPhoto,
  compareHomepageStories,
  mapHomepageArticle,
  pickArticleMedia,
  selectHomepageHeroArticles,
  type HomepageArticle,
} from './homepage'

const now = Date.parse('2026-12-19T18:00:00Z')

function article(partial: Partial<HomepageArticle> & Pick<HomepageArticle, 'id' | 'title' | 'published_at'>): HomepageArticle {
  return {
    slug: partial.slug || partial.id,
    excerpt: '',
    content: '',
    is_breaking_news: false,
    is_trending: false,
    is_featured: false,
    views: 0,
    author_name: 'Staff',
    ...partial,
  }
}

describe('pickArticleMedia', () => {
  it('prefers featured_media', () => {
    expect(
      pickArticleMedia({
        title: 'Story',
        featured_media: { file_url: 'https://cdn.example/hero.jpg' },
        featured_image_url: 'https://cdn.example/other.jpg',
      })?.file_url,
    ).toBe('https://cdn.example/hero.jpg')
  })

  it('falls back to featured_image_url, media, and images', () => {
    expect(pickArticleMedia({ featured_image_url: 'https://cdn.example/a.jpg' })?.file_url).toBe(
      'https://cdn.example/a.jpg',
    )
    expect(pickArticleMedia({ media: [{ file_url: 'https://cdn.example/b.jpg' }] })?.file_url).toBe(
      'https://cdn.example/b.jpg',
    )
    expect(pickArticleMedia({ images: [{ url: 'https://cdn.example/c.jpg' }] })?.file_url).toBe(
      'https://cdn.example/c.jpg',
    )
  })
})

describe('selectHomepageHeroArticles', () => {
  it('puts fresh photo stories ahead of stale featured posts', () => {
    const staleFeatured = article({
      id: 'old',
      title: 'June feature',
      published_at: '2026-06-13T13:24:01Z',
      is_featured: true,
      featured_media: { file_url: 'https://cdn.example/old.jpg', alt_text: 'old' },
    })
    const freshPhoto = article({
      id: 'new',
      title: 'December lead',
      published_at: '2026-12-19T16:39:42Z',
      featured_media: { file_url: 'https://cdn.example/new.jpg', alt_text: 'new' },
    })
    const freshNoPhoto = article({
      id: 'text',
      title: 'December text only',
      published_at: '2026-12-19T12:00:00Z',
    })

    const hero = selectHomepageHeroArticles([staleFeatured, freshNoPhoto, freshPhoto], 3, now)
    expect(hero.map((item) => item.id)).toEqual(['new', 'text', 'old'])
  })

  it('still ranks imageless stories without dropping them', () => {
    const imageless = article({
      id: 'plain',
      title: 'No picture',
      published_at: '2026-12-18T10:00:00Z',
    })
    expect(articleHasPhoto(imageless)).toBe(false)
    expect(selectHomepageHeroArticles([imageless], 1, now)[0].id).toBe('plain')
  })
})

describe('mapHomepageArticle', () => {
  it('maps gallery photography onto featured_media', () => {
    const mapped = mapHomepageArticle({
      id: '1',
      title: 'Gallery story',
      slug: 'gallery-story',
      images: [{ url: 'https://cdn.example/gallery.jpg' }],
      published_at: '2026-12-19T00:00:00Z',
    })
    expect(mapped.featured_media?.file_url).toBe('https://cdn.example/gallery.jpg')
  })
})

describe('compareHomepageStories', () => {
  it('orders newer photo stories first', () => {
    const older = article({
      id: 'a',
      title: 'Older',
      published_at: '2026-12-01T00:00:00Z',
      featured_media: { file_url: 'https://cdn.example/a.jpg', alt_text: 'a' },
    })
    const newer = article({
      id: 'b',
      title: 'Newer',
      published_at: '2026-12-18T00:00:00Z',
      featured_media: { file_url: 'https://cdn.example/b.jpg', alt_text: 'b' },
    })
    expect(compareHomepageStories(newer, older, now)).toBeLessThan(0)
  })
})
