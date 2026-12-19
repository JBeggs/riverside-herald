'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

export type BreakingNewsTickerItem = {
  id: string
  slug: string
  title: string
  subtitle?: string
}

const ROTATE_MS = 6500

export default function BreakingNewsTicker({ items }: { items: BreakingNewsTickerItem[] }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  const count = items.length
  const safeIndex = count === 0 ? 0 : index % count
  const current = items[safeIndex]

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (count <= 1 || paused || reducedMotion) return
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % count)
    }, ROTATE_MS)
    return () => window.clearInterval(timer)
  }, [count, paused, reducedMotion])

  useEffect(() => {
    if (index >= count) setIndex(0)
  }, [count, index])

  if (!current) return null

  return (
    <div
      className="breaking-ticker border-b border-white/10"
      role="region"
      aria-label="Breaking news"
      data-cy="breaking-news-ticker"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false)
        }
      }}
    >
      <div className="breaking-ticker-inner container-wide">
        <div className="breaking-ticker-label">
          <span className="breaking-ticker-live-dot" aria-hidden />
          Breaking
        </div>

        <div className="breaking-ticker-viewport min-w-0 flex-1">
          <div className="breaking-ticker-track" aria-live={reducedMotion ? 'off' : 'polite'} aria-atomic="true">
            <span className="breaking-ticker-item">
              <Link href={`/articles/${current.slug}`} className="breaking-ticker-link group">
                <span className="breaking-ticker-title group-hover:underline underline-offset-2">
                  {current.title}
                </span>
              </Link>
            </span>
          </div>
        </div>

        {count > 1 ? (
          <div className="breaking-ticker-controls">
            <button
              type="button"
              className="breaking-ticker-nav"
              aria-label="Previous breaking story"
              onClick={() => setIndex((value) => (value - 1 + count) % count)}
            >
              ‹
            </button>
            <span className="breaking-ticker-count" aria-hidden>
              {safeIndex + 1}/{count}
            </span>
            <button
              type="button"
              className="breaking-ticker-nav"
              aria-label="Next breaking story"
              onClick={() => setIndex((value) => (value + 1) % count)}
            >
              ›
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
