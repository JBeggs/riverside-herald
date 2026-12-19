'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Search, Filter, X, Building2, MapPin, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { newsApi } from '@/lib/api'
import { getApiErrorMessage } from '@/lib/api'
import {
  BUSINESS_DIRECTORY_ORDERING,
  mapApiBusinessToDirectoryCard,
  parseBusinessListResponse,
} from '@/lib/business-directory'
import { DirectoryBusinessCard, type GridBusinessListingCardBusiness } from '@/components/businesses/BusinessListingCard'
import { ARTICLE_IMAGE_PLACEHOLDER, getLogoCardUrl, getMediaCardUrl } from '@/lib/image-utils'

interface BusinessSearchAndFilterProps {
  initialBusinesses: GridBusinessListingCardBusiness[]
  initialCount: number
  initialHasMore: boolean
  industries: string[]
  suburbs: string[]
}

function cardCoverSrc(business: GridBusinessListingCardBusiness): string {
  const cover = getMediaCardUrl(business.cover_image)
  if (cover) return cover
  const logoSrc = getLogoCardUrl(business.logo)
  if (logoSrc && logoSrc !== ARTICLE_IMAGE_PLACEHOLDER) return logoSrc
  return ARTICLE_IMAGE_PLACEHOLDER
}

export function BusinessSearchAndFilter({
  initialBusinesses,
  initialCount,
  initialHasMore,
  industries,
  suburbs,
}: BusinessSearchAndFilterProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedIndustry, setSelectedIndustry] = useState('')
  const [selectedSuburb, setSelectedSuburb] = useState('')
  const [customSuburb, setCustomSuburb] = useState('')
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [isSuburbOpen, setIsSuburbOpen] = useState(false)

  const [businesses, setBusinesses] = useState(initialBusinesses)
  const [totalCount, setTotalCount] = useState(initialCount)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const listRequestId = useRef(0)

  const activeSuburb = selectedSuburb || customSuburb.trim()

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchTerm.trim()), 350)
    return () => window.clearTimeout(timer)
  }, [searchTerm])

  const listParams = useMemo(
    () => ({
      ordering: BUSINESS_DIRECTORY_ORDERING,
      search: debouncedSearch || undefined,
      industry: selectedIndustry || undefined,
      address_suburb: activeSuburb || undefined,
    }),
    [debouncedSearch, selectedIndustry, activeSuburb],
  )

  const fetchPage = useCallback(
    async (pageNum: number, mode: 'replace' | 'append') => {
      const requestId = ++listRequestId.current
      if (mode === 'replace') setLoading(true)
      else setLoadingMore(true)
      setError(null)

      try {
        const data = await newsApi.businesses.list({ ...listParams, page: pageNum })
        if (requestId !== listRequestId.current) return

        const { count, next, results } = parseBusinessListResponse(data)
        const mapped = results.map((row) => mapApiBusinessToDirectoryCard(row as Record<string, unknown>))

        setTotalCount(count)
        setHasMore(Boolean(next))
        setPage(pageNum)
        setBusinesses((prev) => (mode === 'append' ? [...prev, ...mapped] : mapped))
      } catch (err) {
        if (requestId !== listRequestId.current) return
        setError(getApiErrorMessage(err, 'Could not load businesses. Check your connection and try again.'))
        if (mode === 'replace') {
          setBusinesses([])
          setTotalCount(0)
          setHasMore(false)
        }
      } finally {
        if (requestId === listRequestId.current) {
          setLoading(false)
          setLoadingMore(false)
        }
      }
    },
    [listParams],
  )

  useEffect(() => {
    const isDefaultFilters = !debouncedSearch && !selectedIndustry && !activeSuburb
    if (isDefaultFilters) {
      setBusinesses(initialBusinesses)
      setTotalCount(initialCount)
      setHasMore(initialHasMore)
      setPage(1)
      setError(null)
      return
    }
    void fetchPage(1, 'replace')
  }, [
    debouncedSearch,
    selectedIndustry,
    activeSuburb,
    fetchPage,
    initialBusinesses,
    initialCount,
    initialHasMore,
  ])

  const clearFilters = () => {
    setSearchTerm('')
    setDebouncedSearch('')
    setSelectedIndustry('')
    setSelectedSuburb('')
    setCustomSuburb('')
    setPage(1)
  }

  const hasActiveFilters = Boolean(searchTerm || selectedIndustry || activeSuburb)
  const showingCount = businesses.length

  return (
    <div className="bg-surface border-b border-border-default">
      <div className="container-wide py-6 max-w-[100vw] overflow-x-hidden">
        <div className="mb-6 rounded-xl border border-border-default bg-[rgb(var(--color-surface-raised)/0.35)] p-4 md:p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-text">List your local business</h2>
              <p className="mt-1 text-sm text-text-muted">
                Add a free listing in a few minutes. New submissions are reviewed before they appear in the directory.
              </p>
            </div>
            <Link
              href="/businesses/create"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:opacity-90"
            >
              List your local business
            </Link>
          </div>
        </div>

        <div className="mb-6 rounded-xl border border-dashed border-primary/40 bg-primary/5 p-4 md:p-5">
          <p className="text-sm md:text-base text-text">
            <span className="font-semibold">No website yet?</span>{' '}
            3 Pillars builds straightforward sites for local shops — contact forms, product pages, and hours that work on
            phones.{' '}
            <a
              href="https://3pillars-frontend.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline hover:opacity-90"
            >
              See how it works
            </a>
          </p>
        </div>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div className="relative flex-1 max-w-lg min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted w-5 h-5" aria-hidden />
            <input
              type="search"
              placeholder="Search businesses…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full min-h-11 pl-10 pr-4 py-3 border border-border-default bg-bg text-text rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              aria-label="Search businesses"
            />
            {searchTerm ? (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                aria-label="Clear search"
              >
                <X className="w-5 h-5" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsFilterOpen(!isFilterOpen)
                  setIsSuburbOpen(false)
                }}
                className={`flex min-h-11 items-center gap-2 px-4 py-3 border rounded-lg transition-colors ${
                  selectedIndustry
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border-default hover:border-neutral-400 text-text'
                }`}
              >
                <Filter className="w-4 h-4 shrink-0" aria-hidden />
                <span className="text-sm font-medium truncate max-w-[10rem]">{selectedIndustry || 'All industries'}</span>
              </button>

              {isFilterOpen ? (
                <div className="absolute top-full left-0 mt-2 w-64 max-w-[calc(100vw-2rem)] bg-surface border border-border-default rounded-lg shadow-lg z-20">
                  <div className="p-4">
                    <h3 className="text-sm font-semibold text-text mb-3">Industry</h3>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedIndustry('')
                          setIsFilterOpen(false)
                        }}
                        className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors ${
                          !selectedIndustry
                            ? 'bg-primary/10 text-primary font-medium'
                            : 'hover:bg-[rgb(var(--color-surface-raised)/0.85)] text-text'
                        }`}
                      >
                        All industries
                      </button>
                      {industries.map((industry) => (
                        <button
                          type="button"
                          key={industry}
                          onClick={() => {
                            setSelectedIndustry(industry)
                            setIsFilterOpen(false)
                          }}
                          className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors ${
                            selectedIndustry === industry
                              ? 'bg-primary/10 text-primary font-medium'
                              : 'hover:bg-[rgb(var(--color-surface-raised)/0.85)] text-text'
                          }`}
                        >
                          {industry}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="relative min-w-0 flex-1 sm:flex-none">
              <button
                type="button"
                onClick={() => {
                  setIsSuburbOpen(!isSuburbOpen)
                  setIsFilterOpen(false)
                }}
                className={`flex min-h-11 w-full sm:w-auto items-center gap-2 px-4 py-3 border rounded-lg transition-colors ${
                  activeSuburb
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border-default hover:border-neutral-400 text-text'
                }`}
              >
                <MapPin className="w-4 h-4 shrink-0" aria-hidden />
                <span className="text-sm font-medium truncate max-w-[10rem]">{activeSuburb || 'All areas'}</span>
              </button>

              {isSuburbOpen ? (
                <div className="absolute top-full right-0 sm:left-0 sm:right-auto mt-2 w-72 max-w-[calc(100vw-2rem)] bg-surface border border-border-default rounded-lg shadow-lg z-20 p-4">
                  <h3 className="text-sm font-semibold text-text mb-3">Area / suburb</h3>
                  <input
                    type="text"
                    list="business-suburb-suggestions"
                    value={customSuburb || selectedSuburb}
                    onChange={(e) => {
                      setCustomSuburb(e.target.value)
                      setSelectedSuburb('')
                    }}
                    placeholder="Type a suburb"
                    className="w-full min-h-10 px-3 py-2 border border-border-default rounded-lg bg-bg text-text text-sm"
                  />
                  <datalist id="business-suburb-suggestions">
                    {suburbs.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                  <SuburbQuickPicks
                    suburbs={suburbs}
                    selectedSuburb={selectedSuburb}
                    onPick={(s) => {
                      setSelectedSuburb(s)
                      setCustomSuburb('')
                      setIsSuburbOpen(false)
                    }}
                    onClear={() => {
                      setSelectedSuburb('')
                      setCustomSuburb('')
                      setIsSuburbOpen(false)
                    }}
                  />
                </div>
              ) : null}
            </div>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="flex min-h-11 items-center gap-1 px-3 py-2 text-sm text-text-muted hover:text-text border border-border-default rounded-lg hover:bg-[rgb(var(--color-surface-raised)/0.85)]"
              >
                <X className="w-4 h-4" aria-hidden />
                Clear
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-text-muted mb-6">
          <span aria-live="polite">
            Showing {showingCount} of {totalCount} business{totalCount === 1 ? '' : 'es'}
            {selectedIndustry ? <span className="ml-1">in {selectedIndustry}</span> : null}
            {activeSuburb ? <span className="ml-1">in {activeSuburb}</span> : null}
          </span>
          {loading ? (
            <span className="inline-flex items-center gap-2 text-text-muted">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
              Loading…
            </span>
          ) : null}
        </div>

        {error ? (
          <div className="mb-6 rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/30 dark:border-red-800 px-4 py-3 text-sm text-red-800 dark:text-red-200">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void fetchPage(1, 'replace')}
              className="mt-2 font-semibold underline hover:opacity-90"
            >
              Try again
            </button>
          </div>
        ) : null}

        {!loading && !error && businesses.length > 0 ? (
          <>
            <div
              className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
              data-cy="businesses-list"
            >
              {businesses.map((business) => (
                <DirectoryBusinessCard key={business.id} business={business} coverSrc={cardCoverSrc(business)} />
              ))}
            </div>

            {hasMore ? (
              <div className="mt-10 text-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void fetchPage(page + 1, 'append')}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border-default bg-surface px-8 py-3 text-sm font-semibold text-text shadow-sm hover:bg-[rgb(var(--color-surface-raised)/0.85)] disabled:opacity-50"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                      Loading more…
                    </>
                  ) : (
                    'Load more'
                  )}
                </button>
              </div>
            ) : null}
          </>
        ) : null}

        {!loading && !error && businesses.length === 0 ? (
          <div className="text-center py-16">
            <Building2 className="w-16 h-16 text-text-muted mx-auto mb-6" aria-hidden />
            <h3 className="text-2xl font-bold text-text mb-4">No businesses found</h3>
            <p className="text-text-muted mb-8 max-w-md mx-auto">
              Nothing matches those filters. Try a different search or area, or list your business for free.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex min-h-11 items-center px-6 py-3 bg-primary text-on-primary font-semibold rounded-lg hover:opacity-90"
                >
                  Clear filters
                </button>
              ) : null}
              <Link
                href="/businesses/create"
                className="inline-flex min-h-11 items-center px-6 py-3 border border-border-default font-semibold rounded-lg hover:bg-[rgb(var(--color-surface-raised)/0.85)]"
              >
                List your business
              </Link>
            </div>
          </div>
        ) : null}
      </div>

      {(isFilterOpen || isSuburbOpen) && (
        <button
          type="button"
          className="fixed inset-0 z-10 cursor-default bg-transparent"
          aria-label="Close filters"
          onClick={() => {
            setIsFilterOpen(false)
            setIsSuburbOpen(false)
          }}
        />
      )}
    </div>
  )
}

function SuburbQuickPicks({
  suburbs,
  selectedSuburb,
  onPick,
  onClear,
}: {
  suburbs: string[]
  selectedSuburb: string
  onPick: (s: string) => void
  onClear: () => void
}) {
  if (suburbs.length === 0) return null
  return (
    <div className="mt-3 flex flex-wrap gap-2 max-h-32 overflow-y-auto">
      <button
        type="button"
        onClick={onClear}
        className={`px-2 py-1 text-xs rounded-full border ${
          !selectedSuburb ? 'border-primary bg-primary/10 text-primary' : 'border-border-default text-text-muted'
        }`}
      >
        All areas
      </button>
      {suburbs.map((s) => (
        <button
          type="button"
          key={s}
          onClick={() => onPick(s)}
          className={`px-2 py-1 text-xs rounded-full border ${
            selectedSuburb === s ? 'border-primary bg-primary/10 text-primary' : 'border-border-default text-text-muted'
          }`}
        >
          {s}
        </button>
      ))}
    </div>
  )
}