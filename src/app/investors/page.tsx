import type { Metadata } from 'next'
import Link from 'next/link'
import StaticInfoPage from '@/components/site/StaticInfoPage'
import {
  DEFAULT_OG_IMAGE_ALT,
  DEFAULT_SITE_ORIGIN,
  buildSocialMetadata,
} from '@/lib/social-metadata'

const PAGE_TITLE = 'Partners & Investors | Riverside Herald'
const PAGE_DESCRIPTION =
  'Private expressions of interest from local partners and investors who want to help grow Riverside Herald — community news and a local business platform for Hartbeespoort, Brits, and Broederstroom.'

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  ...buildSocialMetadata({
    origin: DEFAULT_SITE_ORIGIN,
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    imageAlt: DEFAULT_OG_IMAGE_ALT,
    url: `${DEFAULT_SITE_ORIGIN}/investors`,
  }),
}

const INVESTOR_PHONE_DISPLAY = '072 523 5515'
const INVESTOR_PHONE_TEL = '+27725235515'
const INVESTOR_WHATSAPP_URL = 'https://wa.me/27725235515'
const INVESTOR_EMAIL = 'django.python.pro@gmail.com'

export default function InvestorsPage() {
  return (
    <StaticInfoPage
      title="Local partners & investors"
      intro="Riverside Herald is a community news site and local business platform serving Hartbeespoort, Brits, Broederstroom, and nearby areas. If you live or work here and want to help it grow, I would like to hear from you — this page is for private conversations only, not a public fundraising offer."
    >
      <h2>What Riverside Herald is today</h2>
      <ul>
        <li>
          Local community news and daily briefings covering Hartbeespoort, Brits, Broederstroom, and surrounding
          areas.
        </li>
        <li>
          A growing local business directory at{' '}
          <Link href="/businesses">/businesses</Link> that helps residents find local shops and services.
        </li>
        <li>
          A built-in path for local businesses to get a website and online storefront online without a long, painful
          setup.
        </li>
      </ul>

      <h2>How the business earns</h2>
      <p>Three main revenue lines, all tied to real local businesses:</p>
      <ul>
        <li>
          <strong>Business directory listings</strong> — featured and ongoing visibility for local businesses in the
          directory.
        </li>
        <li>
          <strong>Sponsored and featured articles</strong> — spotlights and community promotions for businesses that
          want to reach local readers.
        </li>
        <li>
          <strong>Website and storefront packages</strong> — building and hosting simple online shops and websites for
          local traders who are not yet online.
        </li>
      </ul>

      <h2>Ways to partner</h2>
      <p>Terms are discussed privately — nothing on this page is a binding offer. Common shapes include:</p>
      <ul>
        <li>
          <strong>Equity partner</strong> — co-ownership with capital and/or strategic local reach (distribution,
          introductions, credibility).
        </li>
        <li>
          <strong>Revenue-share partner</strong> — aligned with growth in local sales, directory listings, or business
          onboarding.
        </li>
        <li>
          <strong>Founding local sponsor</strong> — a local business backing the publication in exchange for long-term,
          agreed visibility.
        </li>
      </ul>

      <div className="not-prose my-8 rounded-xl border border-border-default bg-surface p-5 md:p-6 shadow-card">
        <h2 className="text-lg font-semibold text-text mb-3">Get in touch</h2>
        <p className="text-text-muted text-sm md:text-base mb-4">
          Call or WhatsApp, email a short note about what you have in mind, or use the contact form if you prefer.
        </p>
        <ul className="space-y-2 text-text-muted text-sm md:text-base">
          <li>
            Phone / WhatsApp:{' '}
            <a href={`tel:${INVESTOR_PHONE_TEL}`} className="text-primary hover:opacity-90">
              {INVESTOR_PHONE_DISPLAY}
            </a>
            {' · '}
            <a
              href={INVESTOR_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:opacity-90"
            >
              WhatsApp
            </a>
          </li>
          <li>
            Email:{' '}
            <a href={`mailto:${INVESTOR_EMAIL}`} className="text-primary hover:opacity-90">
              {INVESTOR_EMAIL}
            </a>
          </li>
          <li>
            <Link href="/contact" className="text-primary hover:opacity-90">
              Contact page
            </Link>
          </li>
        </ul>
      </div>

      <p className="text-sm text-text-muted border-t border-border-default pt-6 not-prose">
        <strong className="text-text">Notice:</strong> This page is for private partner and investor inquiries only. It
        is not a public offer of shares or other securities and does not constitute an offer to the public under the
        South African Companies Act (section 96). Any discussion of investment or partnership happens one-on-one after
        you reach out.
      </p>
    </StaticInfoPage>
  )
}