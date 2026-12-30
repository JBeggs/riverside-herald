import { serverNewsApi } from '@/lib/api-server'
import type { Metadata } from 'next'
import { BusinessSearchAndFilter } from '@/components/businesses/BusinessSearchAndFilter'
import { loadSiteSettingsMap, siteLabelFromMap } from '@/lib/site-settings'
import {
  BUSINESSES_OG_IMAGE_ALT,
  BUSINESSES_OG_IMAGE_PATH,
  buildSocialMetadata,
  resolveMetadataOrigin,
} from '@/lib/social-metadata'
import { getEcommerceCompanySlug, mapCoverImageForCard, resolveBusinessLogo } from '@/lib/business-media'
import {
  BUSINESS_DIRECTORY_ORDERING,
  collectIndustriesAndSuburbs,
  fetchAllBusinessesForFacets,
  mapApiBusinessToDirectoryCard,
  parseBusinessListResponse,
} from '@/lib/business-directory'

export async function generateMetadata(): Promise<Metadata> {
  const [map, origin] = await Promise.all([loadSiteSettingsMap(), resolveMetadataOrigin()])
  const name = siteLabelFromMap(map, 'site_name', 'Riverside Herald')
  const title = `${name} Local Business Directory for Broederstroom, Hartbeespoort & Brits`
  const description =
    'Find local businesses in Broederstroom, Hartbeespoort and Brits. Discover services, read reviews, and support local entrepreneurs.'
  return {
    title,
    description,
    ...buildSocialMetadata({
      origin,
      title,
      description,
      imagePath: BUSINESSES_OG_IMAGE_PATH,
      imageAlt: BUSINESSES_OG_IMAGE_ALT,
      url: `${origin}/businesses`,
    }),
  }
}

async function mapBusinessesWithBanners(businesses: Record<string, unknown>[]) {
  const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api').replace(/\/+$/, '')
  const bannerBySlug = new Map<string, { file_url?: string; thumbnail_url?: string }>()

  await Promise.all(
    businesses.map(async (business) => {
      const heroSlug = getEcommerceCompanySlug(business)
      if (!heroSlug) return
      try {
        const response = await fetch(`${apiBaseUrl}/news/page-heroes/?page_slug=home&enabled=true`, {
          headers: {
            'Content-Type': 'application/json',
            'X-Company-Slug': heroSlug,
          },
          cache: 'no-store',
        })
        if (!response.ok) return
        const data: unknown = await response.json()
        const rows = Array.isArray(data) ? data : ((data as { results?: unknown[] })?.results || [])
        const heroImage = (rows as { image?: { file_url?: string } }[])?.[0]?.image
        if (heroImage?.file_url) {
          bannerBySlug.set(String(business.slug || heroSlug), heroImage)
        }
      } catch {
        // Per-business banner failures should not block the directory.
      }
    }),
  )

  return businesses.map((business) => {
    const slug = String(business.slug || '')
    const homeBanner = bannerBySlug.get(slug)
    const base = mapApiBusinessToDirectoryCard(business)
    return {
      ...base,
      logo: resolveBusinessLogo(business),
      cover_image: mapCoverImageForCard(business.cover_image as Parameters<typeof mapCoverImageForCard>[0], `${base.name} cover`, homeBanner),
    }
  })
}

async function getDirectoryBootstrap() {
  const firstPageData = await serverNewsApi.businesses.list({
    skipTenant: true,
    page: 1,
    ordering: BUSINESS_DIRECTORY_ORDERING,
  })
  const { count, next, results } = parseBusinessListResponse(firstPageData)
  const firstRows = results as Record<string, unknown>[]
  const initialBusinesses = await mapBusinessesWithBanners(firstRows)

  const allForFacets = await fetchAllBusinessesForFacets((params) =>
    serverNewsApi.businesses.list({ skipTenant: true, ...params }),
  )
  const { industries, suburbs } = collectIndustriesAndSuburbs(allForFacets)

  return {
    initialBusinesses,
    initialCount: count,
    initialHasMore: Boolean(next),
    industries,
    suburbs,
  }
}

export default async function BusinessesPage() {
  let bootstrap
  try {
    bootstrap = await getDirectoryBootstrap()
  } catch (error) {
    console.error('Error loading business directory:', error)
    bootstrap = {
      initialBusinesses: [],
      initialCount: 0,
      initialHasMore: false,
      industries: [] as string[],
      suburbs: [] as string[],
    }
  }

  return (
    <div className="min-h-screen bg-bg text-text overflow-x-hidden">
      <div className="bg-[rgb(var(--color-surface-raised)/0.35)] py-16 border-b border-border-default">
        <div className="container-wide">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-text mb-6">Local Businesses</h1>
            <p className="text-xl text-text-muted leading-relaxed">
              Discover and connect with local businesses in your community. Find services, read reviews, and support local
              entrepreneurs.
            </p>
          </div>
        </div>
      </div>

      <BusinessSearchAndFilter
        initialBusinesses={bootstrap.initialBusinesses}
        initialCount={bootstrap.initialCount}
        initialHasMore={bootstrap.initialHasMore}
        industries={bootstrap.industries}
        suburbs={bootstrap.suburbs}
      />
    </div>
  )
}