'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import { MapPin, Phone, Globe, Star, CheckCircle } from 'lucide-react'

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
}
import SafeImage from '@/components/ui/SafeImage'
import {
  formatBusinessLocality,
  normalizeTelHref,
  normalizeWebsiteUrl,
  resolveWhatsAppUrl,
} from '@/lib/business-contact'

function renderStars(rating: number, size: 'sm' | 'md' = 'sm') {
  const stars = []
  const fullStars = Math.floor(rating)
  const hasHalfStar = rating % 1 !== 0
  const starSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'

  for (let i = 0; i < fullStars; i++) {
    stars.push(<Star key={i} className={`${starSize} fill-yellow-400 text-yellow-400`} />)
  }

  if (hasHalfStar) {
    stars.push(
      <div key="half" className="relative">
        <Star className={`${starSize} text-gray-300`} />
        <div className="absolute inset-0 overflow-hidden" style={{ width: '50%' }}>
          <Star className={`${starSize} fill-yellow-400 text-yellow-400`} />
        </div>
      </div>,
    )
  }

  const remainingStars = 5 - Math.ceil(rating)
  for (let i = 0; i < remainingStars; i++) {
    stars.push(<Star key={`empty-${i}`} className={`${starSize} text-gray-300`} />)
  }

  return stars
}

export type GridBusinessListingCardBusiness = {
  id: string
  name: string
  slug: string
  description?: string
  industry?: string
  is_verified?: boolean
  is_featured?: boolean
  rating: number
  review_count: number
  address_suburb?: string
  address?: string
  city?: string
  state?: string
  phone?: string
  website?: string
  website_url?: string
  social_links?: Record<string, string>
  services?: string[]
  cover_image?: { file_url?: string; thumbnail_url?: string | null; alt_text?: string } | null
  logo?: { file_url?: string; thumbnail_url?: string | null; alt_text?: string } | null
}

export type BusinessListingCardBusiness = GridBusinessListingCardBusiness

function VerifiedBadge({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex items-center gap-1 px-2 py-1 bg-green-600 text-white rounded-full text-xs font-semibold shadow-sm ${className}`}
    >
      <CheckCircle className="w-3 h-3 shrink-0" aria-hidden />
      <span>Verified</span>
    </div>
  )
}

function CardQuickActions({ business }: { business: GridBusinessListingCardBusiness }) {
  const tel = normalizeTelHref(business.phone)
  const web = normalizeWebsiteUrl(business.website || business.website_url)
  const whatsapp = resolveWhatsAppUrl(business.social_links)

  if (!tel && !web && !whatsapp) return null

  return (
    <div className="flex flex-wrap gap-2 mb-3">
      {whatsapp ? (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-default bg-[rgb(var(--color-surface-raised)/0.5)] px-3 py-2 text-xs font-semibold text-text hover:bg-[rgb(var(--color-surface-raised)/0.85)] sm:flex-none sm:min-w-[5.5rem]"
        >
          <WhatsAppIcon className="w-4 h-4 text-green-600 shrink-0" />
          WhatsApp
        </a>
      ) : null}
      {tel ? (
        <a
          href={tel}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-default bg-[rgb(var(--color-surface-raised)/0.5)] px-3 py-2 text-xs font-semibold text-text hover:bg-[rgb(var(--color-surface-raised)/0.85)] sm:flex-none sm:min-w-[5.5rem]"
        >
          <Phone className="w-4 h-4 text-primary shrink-0" aria-hidden />
          Call
        </a>
      ) : null}
      {web ? (
        <a
          href={web}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-default bg-[rgb(var(--color-surface-raised)/0.5)] px-3 py-2 text-xs font-semibold text-text hover:bg-[rgb(var(--color-surface-raised)/0.85)] sm:flex-none sm:min-w-[5.5rem]"
        >
          <Globe className="w-4 h-4 text-primary shrink-0" aria-hidden />
          Website
        </a>
      ) : null}
    </div>
  )
}

export function DirectoryBusinessCard({
  business,
  coverSrc,
}: {
  business: GridBusinessListingCardBusiness
  coverSrc: string
}) {
  const [revealed, setRevealed] = useState(false)
  const onLoad = useCallback(() => setRevealed(true), [])
  const locality = formatBusinessLocality(business.address_suburb, business.city, business.state)

  return (
    <article
      className={`bg-surface rounded-xl shadow-sm hover:shadow-lg transition-shadow duration-200 overflow-hidden border border-border-default min-w-0 ${
        revealed ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="relative h-40 overflow-hidden">
        <SafeImage
          src={coverSrc}
          alt=""
          fill
          imgClassName="object-cover hover:scale-105 transition-transform duration-200"
          onLoad={onLoad}
        />
        {business.industry ? (
          <div className="absolute top-3 left-3 max-w-[70%]">
            <span className="px-2 py-1 bg-black/70 text-white text-xs font-medium rounded-full line-clamp-1">
              {business.industry}
            </span>
          </div>
        ) : null}
        {business.is_verified ? (
          <div className="absolute top-3 right-3">
            <VerifiedBadge />
          </div>
        ) : null}
      </div>

      <div className="p-5 min-w-0">
        <h3 className="text-lg font-bold text-text mb-2 line-clamp-2">{business.name}</h3>

        <div className="flex items-center flex-wrap gap-2 mb-3">
          <div className="flex items-center space-x-1">{renderStars(business.rating, 'sm')}</div>
          <span className="text-xs text-text-muted">
            {business.rating.toFixed(1)} ({business.review_count})
          </span>
        </div>

        {business.description ? (
          <p className="text-text-muted text-sm mb-3 line-clamp-2">{business.description}</p>
        ) : null}

        {locality ? (
          <div className="flex items-start gap-1 mb-3 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-text-muted shrink-0 mt-0.5" aria-hidden />
            <span className="text-xs text-text-muted line-clamp-2">{locality}</span>
          </div>
        ) : null}

        <CardQuickActions business={business} />

        <DirectoryViewDetailsLink business={business} />
      </div>
    </article>
  )
}

function DirectoryViewDetailsLink({ business }: { business: GridBusinessListingCardBusiness }) {
  return business.slug ? (
    <div className="pt-3 border-t border-border-default">
      <Link
        href={`/businesses/${business.slug}`}
        className="block w-full min-h-11 text-center px-4 py-2.5 bg-primary text-on-primary text-sm font-medium rounded-lg hover:opacity-90 transition-colors"
      >
        View Details
      </Link>
    </div>
  ) : null
}

export function FeaturedBusinessListingCard({
  business,
  coverSrc,
}: {
  business: BusinessListingCardBusiness
  coverSrc: string
}) {
  const [revealed, setRevealed] = useState(false)
  const onLoad = useCallback(() => setRevealed(true), [])
  const locality = formatBusinessLocality(business.address_suburb, business.city, business.state)

  return (
    <article
      className={`bg-surface rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-200 overflow-hidden border border-border-default ${
        revealed ? 'opacity-100 pointer-events-auto transition-opacity duration-200' : 'opacity-0 pointer-events-none transition-opacity duration-200'
      }`}
    >
      <div className="relative h-48 overflow-hidden">
        <SafeImage
          src={coverSrc}
          alt=""
          fill
          loading="eager"
          imgClassName="object-cover"
          onLoad={onLoad}
        />
        {business.is_verified ? (
          <div className="absolute top-4 right-4">
            <VerifiedBadge />
          </div>
        ) : null}
        {business.industry ? (
          <div className="absolute top-4 left-4">
            <span className="px-2 py-1 bg-black bg-opacity-70 text-white text-xs font-medium rounded-full">
              {business.industry}
            </span>
          </div>
        ) : null}
      </div>

      <div className="p-6">
        <div className="mb-4">
          <h3 className="text-xl font-bold text-text mb-2">{business.name}</h3>
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1">{renderStars(business.rating)}</div>
            <span className="text-sm text-text-muted">
              {business.rating.toFixed(1)} ({business.review_count} reviews)
            </span>
          </div>
        </div>

        {business.description ? <p className="text-text-muted mb-4 line-clamp-2">{business.description}</p> : null}

        {locality ? (
          <div className="flex items-start space-x-2 mb-3">
            <MapPin className="w-4 h-4 text-text-muted mt-0.5 flex-shrink-0" />
            <span className="text-sm text-text-muted line-clamp-2">{locality}</span>
          </div>
        ) : null}

        <CardQuickActions business={business} />

        {business.services && business.services.length > 0 && (
          <div className="mb-4">
            <div className="flex flex-wrap gap-1">
              {business.services.slice(0, 3).map((service: string, index: number) => (
                <span key={index} className="px-2 py-1 bg-[rgb(var(--color-surface-raised)/0.85)] text-text-muted text-xs rounded-full">
                  {service}
                </span>
              ))}
              {business.services.length > 3 && (
                <span className="px-2 py-1 bg-[rgb(var(--color-surface-raised)/0.85)] text-text-muted text-xs rounded-full">
                  +{business.services.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-border-default">
          {business.slug ? (
            <Link href={`/businesses/${business.slug}`} className="text-sm font-medium text-primary hover:opacity-80">
              View Details →
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  )
}

export function GridBusinessListingCard({ business, coverSrc }: { business: BusinessListingCardBusiness; coverSrc: string }) {
  return <DirectoryBusinessCard business={business} coverSrc={coverSrc} />
}