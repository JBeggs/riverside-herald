'use client'

import Link from 'next/link'
import { Clock } from 'lucide-react'
import SafeImage from '@/components/ui/SafeImage'
import { shouldShowExcerptWithSubtitle, trimArticleSubtitle } from '@/lib/article-deck'
import { formatArticleDate, formatArticleDateShort } from '@/lib/date-utils'

export type HomeArticleBlockData = {
  id: string
  title: string
  slug: string
  subtitle?: string
  excerpt?: string
  published_at?: string | null
  author_name?: string
  read_time_minutes?: number
  views?: number
  category?: { name: string; color: string; slug?: string }
}

function categoryLabel(name?: string) {
  const raw = (name || '').trim()
  if (!raw) return ''
  return raw.replace(/\b\w/g, (ch) => ch.toUpperCase())
}

function CategoryBadge({
  category,
  overlay = false,
}: {
  category?: { name: string; color: string }
  overlay?: boolean
}) {
  if (!category) return null
  if (overlay) {
    return (
      <span
        translate="no"
        className="inline-flex w-fit items-center rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white"
        style={{ backgroundColor: category.color || 'rgb(var(--color-primary))' }}
      >
        {categoryLabel(category.name)}
      </span>
    )
  }
  return (
    <span
      translate="no"
      className="tag tag-primary mb-1.5 w-fit"
      style={{
        backgroundColor: `${category.color}20`,
        color: category.color,
      }}
    >
      {categoryLabel(category.name)}
    </span>
  )
}

function ImageFallback({ label }: { label: string }) {
  return (
    <div className="flex h-full w-full items-end bg-[linear-gradient(160deg,rgb(var(--color-secondary)),rgb(15_23_42))] p-4">
      <span className="font-heading text-lg text-white/90 leading-snug line-clamp-3">{label}</span>
    </div>
  )
}

/** Large featured tile (hero grid). */
export function HomeFeaturedArticleBlock({
  article,
  imageUrl,
  locale,
}: {
  article: HomeArticleBlockData
  imageUrl: string | null
  locale: string
}) {
  const subtitle = trimArticleSubtitle(article.subtitle)
  const showExcerpt = shouldShowExcerptWithSubtitle(subtitle, article.excerpt)
  const href = `/articles/${article.slug}`

  return (
    <article className="home-lead-card card-elevated overflow-hidden">
      <Link href={href} className="home-lead-media relative block h-52 sm:h-64 md:h-72 lg:h-[22rem] w-full overflow-hidden bg-[rgb(var(--color-surface-raised)/0.85)]">
        {imageUrl ? (
          <SafeImage
            src={imageUrl}
            alt=""
            fill
            className="rounded-none"
            imgClassName="object-cover"
            loading="eager"
            decoding="async"
          />
        ) : (
          <ImageFallback label={article.title} />
        )}
        <div className="absolute top-3 left-3 md:top-4 md:left-4">
          <CategoryBadge category={article.category} overlay />
        </div>
      </Link>
      <div className="p-4 md:p-6">
        <h2 className="heading-lg mb-3">
          <Link href={href} className="hover:text-primary">
            {article.title}
          </Link>
        </h2>
        {subtitle ? (
          <p className="text-base md:text-lg text-text-muted mb-3 line-clamp-3 leading-snug" data-cy="article-card-subtitle" data-testid="article-card-subtitle">
            {subtitle}
          </p>
        ) : null}
        {showExcerpt && article.excerpt ? (
          <p className="body-lg mb-4 line-clamp-3 text-text-muted">{article.excerpt}</p>
        ) : null}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs md:text-sm text-neutral-500 space-y-2 sm:space-y-0">
          <div className="flex items-center space-x-3 md:space-x-4">
            <span className="truncate max-w-[150px]">By {article.author_name || 'Staff Writer'}</span>
            <span className="flex items-center flex-shrink-0">
              <Clock className="w-4 h-4 mr-1" />
              {article.read_time_minutes || 5} min read
            </span>
          </div>
          <time className="flex-shrink-0">
            {formatArticleDate(article.published_at, {
              locale,
              draftLabel: 'Draft',
              emptyLabel: '—',
            })}
          </time>
        </div>
      </div>
    </article>
  )
}

/** Compact horizontal card (featured sidebar column). */
export function HomeSideArticleBlock({
  article,
  imageUrl,
  locale,
}: {
  article: HomeArticleBlockData
  imageUrl: string | null
  locale: string
}) {
  const subtitle = trimArticleSubtitle(article.subtitle)
  const href = `/articles/${article.slug}`

  return (
    <article className="home-card card overflow-hidden flex gap-3 md:gap-4 p-3 md:p-4 items-stretch hover:-translate-y-0.5 transition-transform">
      <Link
        href={href}
        className="home-card-media relative block w-[5.5rem] sm:w-24 md:w-28 shrink-0 rounded-md overflow-hidden bg-[rgb(var(--color-surface-raised)/0.85)] self-center aspect-[4/3]"
        aria-hidden
        tabIndex={-1}
      >
        {imageUrl ? (
          <SafeImage
            src={imageUrl}
            alt=""
            fill
            sizes="(max-width: 640px) 88px, 112px"
            imgClassName="object-cover object-center"
            loading="eager"
            decoding="async"
          />
        ) : (
          <ImageFallback label="" />
        )}
      </Link>
      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <CategoryBadge category={article.category} />
        <h3 className="heading-xs mb-1 line-clamp-3 leading-snug">
          <Link href={href} className="hover:text-primary">
            {article.title}
          </Link>
        </h3>
        {subtitle ? (
          <p className="text-xs md:text-sm text-text-muted mb-2 line-clamp-2 leading-snug" data-cy="article-card-subtitle" data-testid="article-card-subtitle">
            {subtitle}
          </p>
        ) : null}
        <div className="flex items-center text-[10px] md:text-xs text-neutral-500 mt-0.5">
          <span className="truncate">{article.author_name || 'Staff Writer'}</span>
          <span className="mx-1.5 flex-shrink-0">•</span>
          <time className="flex-shrink-0 whitespace-nowrap">
            {formatArticleDateShort(article.published_at, locale) || '—'}
          </time>
          {article.read_time_minutes ? (
            <>
              <span className="mx-1.5 flex-shrink-0">•</span>
              <span className="flex-shrink-0">{article.read_time_minutes} min</span>
            </>
          ) : null}
        </div>
      </div>
    </article>
  )
}

/** Card with top image (Latest grid). */
export function HomeGridArticleBlock({
  article,
  imageUrl,
  locale,
}: {
  article: HomeArticleBlockData
  imageUrl: string | null
  locale: string
}) {
  const subtitle = trimArticleSubtitle(article.subtitle)
  const showExcerpt = shouldShowExcerptWithSubtitle(subtitle, article.excerpt)

  return (
    <article className="home-card card overflow-hidden h-full hover:-translate-y-0.5 transition-transform">
      <div className="home-card-media relative h-40 sm:h-48 w-full bg-[rgb(var(--color-surface-raised)/0.85)]">
        {imageUrl ? (
          <SafeImage
            src={imageUrl}
            alt=""
            fill
            imgClassName="object-cover"
            loading="lazy"
          />
        ) : (
          <ImageFallback label={article.title} />
        )}
        {article.category ? (
          <span
            translate="no"
            className="absolute top-3 left-3 tag tag-primary"
            style={{
              backgroundColor: `${article.category.color}20`,
              color: article.category.color,
            }}
          >
            {categoryLabel(article.category.name)}
          </span>
        ) : null}
      </div>
      <div className="p-3 md:p-4">
        <h3 className="heading-xs mb-2 line-clamp-2">
          <Link href={`/articles/${article.slug}`} className="hover:text-primary">
            {article.title}
          </Link>
        </h3>
        {subtitle ? (
          <p className="text-xs md:text-sm text-text-muted mb-2 line-clamp-2 leading-snug" data-cy="article-card-subtitle" data-testid="article-card-subtitle">
            {subtitle}
          </p>
        ) : null}
        {showExcerpt && article.excerpt ? (
          <p className="text-xs md:text-sm mb-3 text-text-muted line-clamp-2">{article.excerpt}</p>
        ) : null}
        <div className="flex items-center justify-between text-[10px] md:text-xs text-neutral-500">
          <span className="truncate max-w-[100px]">{article.author_name || 'Staff Writer'}</span>
          <span className="flex items-center gap-2 flex-shrink-0">
            {article.read_time_minutes ? <span>{article.read_time_minutes} min</span> : null}
            <time>{formatArticleDateShort(article.published_at, locale) || '—'}</time>
          </span>
        </div>
      </div>
    </article>
  )
}

/** Trending sidebar row (no lead image). */
export function HomeTrendingMeta({ article, locale }: { article: HomeArticleBlockData; locale: string }) {
  return (
    <div className="text-xs text-neutral-500">
      {(article.views ?? 0).toLocaleString()} views • {formatArticleDateShort(article.published_at, locale) || '—'}
    </div>
  )
}
