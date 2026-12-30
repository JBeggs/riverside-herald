import { serverNewsApi } from '@/lib/api-server'
import Link from 'next/link'
import { MapPin, TrendingUp } from 'lucide-react'
import {
  HomeFeaturedArticleBlock,
  HomeGridArticleBlock,
  HomeSideArticleBlock,
  HomeTrendingMeta,
} from '@/components/home/HomeArticleBlocks'
import HomeFeaturedBusinessesSlideshow from '@/components/home/HomeFeaturedBusinessesSlideshow'
import BreakingNewsTicker from '@/components/home/BreakingNewsTicker'
import { sortArticlesByPublishedAtDesc } from '@/lib/date-utils'
import { getArticleCardImageUrl, getArticleImageUrl } from '@/lib/image-utils'
import { DEFAULT_CURRENCY } from '@/lib/format-price'
import {
  getEcommerceCompanySlug,
  mapCoverImageForCard,
  resolveBusinessLogo,
  resolveProductCardImage,
} from '@/lib/business-media'
import { BUSINESS_DIRECTORY_ORDERING } from '@/lib/business-directory'
import {
  HOME_CATEGORY_SPOTLIGHTS,
  categoryDisplayName,
  dedupeArticlesById,
  groupArticlesByCategory,
  mapHomepageArticle,
  selectHomepageHeroArticles,
  selectLatestArticles,
  selectTrendingArticles,
  type HomepageArticle,
} from '@/lib/homepage'

interface Business {
  id: string
  name: string
  slug: string
  description: string
  industry: string
  city: string
  address_suburb?: string
  rating: number
  review_count?: number
  website_url?: string
  website?: string
  phone?: string
  email?: string
  is_verified?: boolean
  is_featured?: boolean
  social_links?: Record<string, string>
  logo?: {
    file_url: string
    thumbnail_url?: string
  }
  cover_image?: {
    file_url: string
    thumbnail_url?: string | null
    alt_text?: string
  }
  products?: Array<{
    id: string
    name: string
    price?: number
    currency?: string
    image?: { file_url: string }
    description?: string
  }>
}

async function fetchAllPublishedArticles(): Promise<any[]> {
  const first: any = await serverNewsApi.articles.list({
    status: 'published',
    ordering: '-published_at',
    page: 1,
    skipTenant: true,
  })
  const firstResults = first?.results ?? (Array.isArray(first) ? first : [])
  const collected = [...firstResults]
  const total = Number(first?.count ?? collected.length)
  const pageSize = Math.max(firstResults.length, 1)
  const totalPages = Math.min(12, Math.max(1, Math.ceil(total / pageSize)))

  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        serverNewsApi.articles
          .list({
            status: 'published',
            ordering: '-published_at',
            page: i + 2,
            skipTenant: true,
          })
          .catch(() => ({ results: [] })),
      ),
    )
    for (const page of rest) {
      const rows = (page as any)?.results ?? (Array.isArray(page) ? page : [])
      collected.push(...rows)
    }
  }

  return dedupeArticlesById(collected)
}

async function getHomepageData() {
  try {
    const settingsData: any = await serverNewsApi.siteSettings.list({ skipTenant: true })
    const settingsArray = Array.isArray(settingsData) ? settingsData : (settingsData?.results || [])
    const settingsMap: Record<string, any> = {}

    settingsArray.forEach((setting: any) => {
      try {
        settingsMap[setting.key] = setting.type === 'json'
          ? JSON.parse(setting.value)
          : setting.value
      } catch {
        settingsMap[setting.key] = setting.value
      }
    })

    const [rawArticles, breakingRaw]: [any[], any] = await Promise.all([
      fetchAllPublishedArticles(),
      serverNewsApi.articles
        .list({
          status: 'published',
          is_breaking_news: true,
          ordering: '-published_at',
          skipTenant: true,
        })
        .catch(() => ({ results: [] })),
    ])

    const articles: HomepageArticle[] = sortArticlesByPublishedAtDesc(rawArticles.map(mapHomepageArticle))
    const breakingFromFlag = Array.isArray(breakingRaw)
      ? breakingRaw
      : (breakingRaw?.results ?? [])
    const breakingNewsItems = sortArticlesByPublishedAtDesc(
      dedupeArticlesById([
        ...breakingFromFlag.map(mapHomepageArticle),
        ...articles.filter((article) => article.is_breaking_news),
      ]),
    )

    const featuredArticles = selectHomepageHeroArticles(articles, 6)
    const heroIds = new Set(featuredArticles.map((article) => article.id))
    const trendingArticles = selectTrendingArticles(articles, 5)
    const recentArticles = selectLatestArticles(articles, heroIds, 6)
    const byCategory = groupArticlesByCategory(articles)
    const localStories = (byCategory['local-news'] || []).slice(0, 4)

    const businessesData: unknown = await serverNewsApi.businesses.listEnhanced({
      skipTenant: true,
      includeProducts: true,
      ordering: BUSINESS_DIRECTORY_ORDERING,
      status: 'published',
    })
    const businessesArray = Array.isArray(businessesData)
      ? businessesData
      : ((businessesData as { results?: unknown[] })?.results || [])
    const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api').replace(/\/+$/, '')
    const businessHomeBannerBySlug = new Map<string, { file_url?: string; thumbnail_url?: string }>()
    await Promise.all(
      businessesArray.map(async (business: any) => {
        const heroSlug = getEcommerceCompanySlug(business)
        if (!heroSlug) return
        try {
          const response = await fetch(
            `${apiBaseUrl}/news/page-heroes/?page_slug=home&enabled=true`,
            {
              headers: {
                'Content-Type': 'application/json',
                'X-Company-Slug': heroSlug,
              },
              cache: 'no-store',
            }
          )
          if (!response.ok) return
          const heroData: any = await response.json()
          const rows = Array.isArray(heroData) ? heroData : (heroData?.results || [])
          const heroImage = rows?.[0]?.image
          if (heroImage?.file_url) {
            businessHomeBannerBySlug.set(String(business.slug || heroSlug), heroImage)
          }
        } catch {
          // Ignore individual banner fetch errors so homepage still renders.
        }
      })
    )

    const businesses: Business[] = (businessesArray as any[])
      .filter((business) => {
        const status = business.status
        return status == null || status === '' || status === 'published'
      })
      .map((business: any) => {
      const mappedProducts = Array.isArray(business.products)
        ? business.products.map((product: any) => {
            const image = resolveProductCardImage(product)
            return image ? { ...product, image } : product
          })
        : []
      const bannerFromHomeHero = businessHomeBannerBySlug.get(String(business.slug || ''))
      const name = String(business.name ?? '')

      return {
        id: String(business.id ?? ''),
        name,
        slug: String(business.slug ?? ''),
        description: String(business.description ?? ''),
        industry: String(business.industry ?? ''),
        city: String(business.address_city ?? business.city ?? ''),
        address_suburb: String(business.address_suburb ?? ''),
        rating: parseFloat(String(business.rating ?? '0')) || 0,
        review_count: Number(business.review_count ?? 0) || 0,
        website_url: String(business.website ?? business.website_url ?? ''),
        website: String(business.website ?? ''),
        phone: business.phone ? String(business.phone) : undefined,
        email: business.email ? String(business.email) : undefined,
        is_verified: Boolean(business.is_verified),
        is_featured: Boolean(business.is_featured),
        social_links: (business.social_links as Record<string, string>) || {},
        logo: resolveBusinessLogo(business) ?? undefined,
        cover_image: mapCoverImageForCard(
          business.cover_image as Parameters<typeof mapCoverImageForCard>[0],
          `${name} cover`,
          bannerFromHomeHero,
        ) ?? undefined,
        products: mappedProducts,
      }
    })

    return {
      settings: settingsMap,
      breakingNewsItems,
      featuredArticles,
      trendingArticles,
      recentArticles,
      byCategory,
      localStories,
      businesses
    }
  } catch (error) {
    console.error('Error fetching homepage data:', error)
    return {
      settings: {},
      breakingNewsItems: [],
      featuredArticles: [],
      trendingArticles: [],
      recentArticles: [],
      byCategory: {},
      localStories: [],
      businesses: []
    }
  }
}

function getSideImageUrl(article?: HomepageArticle) {
  if (!article?.featured_media?.file_url) return null
  return getArticleImageUrl(article)
}

function getImageUrl(article?: HomepageArticle) {
  if (!article?.featured_media?.file_url) return null
  return getArticleCardImageUrl(article) || null
}

export default async function HomePage() {
  const {
    settings,
    breakingNewsItems,
    featuredArticles,
    trendingArticles,
    recentArticles,
    byCategory,
    localStories,
    businesses,
  } = await getHomepageData()

  const siteName = String(settings.site_name ?? '').trim() || 'Riverside Herald'
  const tagline = String(settings.site_tagline ?? '').trim() || 'Hartbeespoort local news, and the stories shaping South Africa and the world'
  const defaultLocale = String(settings.default_locale ?? '').trim() || 'en-ZA'
  const defaultCurrency =
    String(settings.currency ?? settings.default_currency ?? '').trim() || DEFAULT_CURRENCY

  const lead = featuredArticles[0]
  const secondary = featuredArticles.slice(1, 4)
  const extraHero = featuredArticles.slice(4, 6)

  return (
    <div className="home-page bg-bg min-h-screen">
      {breakingNewsItems.length > 0 ? (
        <BreakingNewsTicker
          items={breakingNewsItems.map((article) => ({
            id: article.id,
            slug: article.slug,
            title: article.title,
            subtitle: article.subtitle,
          }))}
        />
      ) : null}

      <section
        className="home-hero-section py-8 md:py-12 bg-gradient-to-b from-neutral-50 via-bg to-bg"
        data-cy="home-featured"
      >
        <div className="container-wide">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between mb-6 md:mb-8">
            <div className="max-w-3xl">
              <p className="home-hero-kicker text-primary font-semibold tracking-[0.2em] uppercase text-xs mb-2">
                {siteName} · Hartbeespoort
              </p>
              <h1 className="heading-xl mb-2 text-text">Today&rsquo;s top stories</h1>
              <p className="text-base md:text-lg text-neutral-600">{tagline}</p>
            </div>
            <Link href="/articles" className="text-sm font-semibold text-primary hover:underline self-start md:self-auto">
              All articles →
            </Link>
          </div>

          {lead ? (
            <div data-cy="article-list">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
                <h2 className="heading-sm font-serif text-text m-0 border-0 pb-0">
                  Featured
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
                <div className="lg:col-span-2 min-w-0">
                  <HomeFeaturedArticleBlock
                    article={lead}
                    imageUrl={getImageUrl(lead)}
                    locale={defaultLocale}
                  />
                </div>
                <div className="space-y-4 md:space-y-5 flex flex-col min-w-0">
                  {secondary.map((article) => (
                    <HomeSideArticleBlock
                      key={article.id}
                      article={article}
                      imageUrl={getSideImageUrl(article)}
                      locale={defaultLocale}
                    />
                  ))}
                </div>
              </div>

              {extraHero.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mt-6 md:mt-8">
                  {extraHero.map((article) => (
                    <HomeGridArticleBlock
                      key={article.id}
                      article={article}
                      imageUrl={getImageUrl(article)}
                      locale={defaultLocale}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-border-default bg-surface p-8 text-center text-text-muted">
              Fresh stories will appear here as soon as they are published.
            </div>
          )}
        </div>
      </section>

      {localStories.length > 0 || businesses.length > 0 ? (
        <section className="py-10 md:py-12 border-y border-border-default bg-[rgb(var(--color-surface-raised)/0.45)]" data-cy="home-local-callout">
          <div className="container-wide">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-stretch">
              <div className="lg:col-span-2 rounded-2xl border border-border-default bg-surface p-5 md:p-7 shadow-card">
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary mb-3">
                  <MapPin className="w-4 h-4" aria-hidden />
                  Hartbeespoort
                </p>
                <h2 className="heading-md mb-3">Local desk &amp; directory</h2>
                <p className="text-text-muted mb-5">
                  Community reporting from the dam, the Crocodile River valley, and the businesses that keep Harties moving.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link href="/category/local-news" className="btn btn-primary text-sm">
                    Local news
                  </Link>
                  <Link href="/businesses" className="btn btn-secondary text-sm">
                    Business directory
                  </Link>
                </div>
              </div>
              <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(localStories.length > 0 ? localStories : recentArticles).slice(0, 4).map((article) => (
                  <HomeGridArticleBlock
                    key={article.id}
                    article={article}
                    imageUrl={getImageUrl(article)}
                    locale={defaultLocale}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {businesses.length > 0 ? (
        <HomeFeaturedBusinessesSlideshow businesses={businesses} defaultCurrency={defaultCurrency} />
      ) : null}

      {HOME_CATEGORY_SPOTLIGHTS.map((spotlight) => {
        const items = (byCategory[spotlight.slug] || []).slice(0, 4)
        if (items.length === 0) return null
        const [first, ...rest] = items
        return (
          <section
            key={spotlight.slug}
            className="py-10 md:py-12 border-t border-border-default"
            data-cy={`home-category-${spotlight.slug}`}
          >
            <div className="container-wide">
              <div className="section-header">
                <h2 className="section-title">{spotlight.label}</h2>
                <Link href={`/category/${spotlight.slug}`} className="btn btn-secondary text-xs md:text-sm">
                  More {categoryDisplayName(spotlight.slug)}
                </Link>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
                <div className="lg:col-span-1 min-w-0">
                  <HomeGridArticleBlock
                    article={first}
                    imageUrl={getImageUrl(first)}
                    locale={defaultLocale}
                  />
                </div>
                <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                  {rest.map((article) => (
                    <HomeSideArticleBlock
                      key={article.id}
                      article={article}
                      imageUrl={getSideImageUrl(article)}
                      locale={defaultLocale}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>
        )
      })}

      <section className="home-latest-section py-10 md:py-14 border-t border-border-default">
        <div className="container-wide">
          <div className="section-header">
            <h2 className="section-title">Latest News</h2>
            <Link href="/articles" className="btn btn-secondary text-xs md:text-sm">View All</Link>
          </div>
          {recentArticles.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {recentArticles.map((article) => (
                <HomeGridArticleBlock
                  key={article.id}
                  article={article}
                  imageUrl={getImageUrl(article)}
                  locale={defaultLocale}
                />
              ))}
            </div>
          ) : (
            <p className="text-text-muted">No further stories to show yet.</p>
          )}

          {trendingArticles.length > 0 && (
            <div className="mt-12 md:mt-16 pt-10 md:pt-12 border-t border-border-default">
              <div className="rounded-2xl border border-border-default bg-surface p-5 md:p-8 shadow-card max-w-4xl mx-auto lg:max-w-none">
                <h3 className="heading-sm mb-6 flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-red-600 flex-shrink-0" />
                  Trending
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 lg:gap-4">
                  {trendingArticles.map((article, index) => (
                    <article key={article.id} className="flex space-x-3 min-w-0">
                      <span className="flex-shrink-0 w-8 h-8 bg-red-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-semibold text-sm leading-snug mb-1">
                          <Link href={`/articles/${article.slug}`} className="hover:text-primary">
                            {article.title}
                          </Link>
                        </h4>
                        {article.subtitle ? (
                          <p className="text-xs text-neutral-600 line-clamp-2 mb-1">{article.subtitle}</p>
                        ) : null}
                        <HomeTrendingMeta article={article} locale={defaultLocale} />
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
