import { mapCoverImageForCard, resolveBusinessLogo } from '@/lib/business-media'
import type { GridBusinessListingCardBusiness } from '@/components/businesses/BusinessListingCard'

export type BusinessListApiResponse = {
  count?: number
  next?: string | null
  previous?: string | null
  results?: unknown[]
}

export const BUSINESS_DIRECTORY_ORDERING = '-is_featured,-is_verified,-rating,name'

export function parseBusinessListResponse(data: unknown): {
  count: number
  next: string | null
  results: unknown[]
} {
  if (Array.isArray(data)) {
    return { count: data.length, next: null, results: data }
  }
  const page = data as BusinessListApiResponse
  const results = Array.isArray(page?.results) ? page.results : []
  const count = typeof page?.count === 'number' ? page.count : results.length
  return { count, next: page?.next ?? null, results }
}

export function mapApiBusinessToDirectoryCard(business: Record<string, unknown>): GridBusinessListingCardBusiness {
  const name = String(business.name ?? '')
  const slug = String(business.slug ?? '')

  return {
    id: String(business.id ?? ''),
    name,
    slug,
    description: String(business.description ?? ''),
    industry: String(business.industry ?? ''),
    is_verified: Boolean(business.is_verified),
    is_featured: Boolean(business.is_featured),
    rating: parseFloat(String(business.rating ?? '0')) || 0,
    review_count: Number(business.review_count ?? 0) || 0,
    address_suburb: String(business.address_suburb ?? ''),
    city: String(business.address_city ?? business.city ?? ''),
    state: String(business.address_province ?? business.state ?? ''),
    phone: String(business.phone ?? ''),
    website: String(business.website ?? business.website_url ?? ''),
    website_url: String(business.website ?? business.website_url ?? ''),
    social_links: (business.social_links as Record<string, string>) || {},
    services: Array.isArray(business.services) ? (business.services as string[]) : [],
    logo: resolveBusinessLogo(business),
    cover_image: mapCoverImageForCard(
      business.cover_image as Parameters<typeof mapCoverImageForCard>[0],
      `${name} cover`,
    ),
  }
}

export function collectIndustriesAndSuburbs(businesses: Record<string, unknown>[]): {
  industries: string[]
  suburbs: string[]
} {
  const industrySet = new Set<string>()
  const suburbSet = new Set<string>()
  for (const b of businesses) {
    const industry = String(b.industry ?? '').trim()
    if (industry) industrySet.add(industry)
    const suburb = String(b.address_suburb ?? '').trim()
    if (suburb) suburbSet.add(suburb)
  }
  return {
    industries: [...industrySet].sort((a, b) => a.localeCompare(b)),
    suburbs: [...suburbSet].sort((a, b) => a.localeCompare(b)),
  }
}

export async function fetchAllBusinessesForFacets(
  listFn: (params: { page: number; ordering: string }) => Promise<unknown>,
): Promise<Record<string, unknown>[]> {
  const all: Record<string, unknown>[] = []
  let page = 1
  let hasMore = true

  while (hasMore) {
    const data = await listFn({ page, ordering: BUSINESS_DIRECTORY_ORDERING })
    const { next, results } = parseBusinessListResponse(data)
    for (const row of results) {
      if (row && typeof row === 'object') all.push(row as Record<string, unknown>)
    }
    hasMore = Boolean(next)
    page += 1
    if (page > 200) break
  }

  return all
}