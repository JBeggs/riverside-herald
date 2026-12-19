import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import BreakingNewsTicker from './BreakingNewsTicker'

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))

const longTitle =
  'ConCourt explains why IEC could not disqualify 181 ANC candidates over an online button after a marathon hearing'

describe('BreakingNewsTicker', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders a full long headline without truncating the title text', () => {
    render(
      <BreakingNewsTicker
        items={[
          {
            id: '1',
            slug: 'concourt-iec',
            title: longTitle,
            subtitle: 'The court says the IEC submit-as-final step has no force of law',
          },
        ]}
      />,
    )

    const region = screen.getByRole('region', { name: 'Breaking news' })
    expect(region).toHaveAttribute('data-cy', 'breaking-news-ticker')
    expect(screen.getByRole('link', { name: new RegExp(longTitle) })).toHaveAttribute(
      'href',
      '/articles/concourt-iec',
    )
    expect(screen.getByText(longTitle).textContent).toBe(longTitle)
  })
})
