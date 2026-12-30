import type { Metadata, Viewport } from 'next'
import { Inter, Playfair_Display } from 'next/font/google'
import { SpeedInsights } from '@vercel/speed-insights/next'
import './globals.css'
import '../styles/pages.css'
import { AuthProvider } from '@/contexts/AuthContext'
import { ToastProvider } from '@/contexts/ToastContext'
import { ConfirmDialogProvider } from '@/contexts/ConfirmDialogContext'
import { ThemeProvider } from '@/contexts/ThemeContext'
import {
  THEME_BOOTSTRAP_SCRIPT,
  DEFAULT_THEME,
  type Theme,
} from '@/contexts/theme-config'
import { defaultThemeFromMap, type SiteSettingsMap } from '@/lib/site-settings'
import { getCompany } from '@/lib/company'
import { CompanyProvider } from '@/contexts/CompanyContext'
import {
  DEFAULT_OG_IMAGE_ALT,
  buildSocialMetadata,
  resolveMetadataOrigin,
} from '@/lib/social-metadata'
import { loadSiteSettingsMap } from '@/lib/site-settings'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAF8F4' },
    { media: '(prefers-color-scheme: dark)', color: '#09090B' },
  ],
}

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
})

const SITE_ICONS: Metadata['icons'] = {
  icon: [
    { url: '/favicon.ico' },
    { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
    { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
    { url: '/favicon-48.png', sizes: '48x48', type: 'image/png' },
    { url: '/favicon-64.png', sizes: '64x64', type: 'image/png' },
    { url: '/favicon-192.png', sizes: '192x192', type: 'image/png' },
    { url: '/favicon.png', sizes: '512x512', type: 'image/png' },
  ],
  shortcut: '/favicon.ico',
  apple: '/apple-touch-icon.png',
}

export async function generateMetadata(): Promise<Metadata> {
  const origin = resolveMetadataOrigin()
  const map = await loadSiteSettingsMap()

  const siteName = (typeof map.site_name === 'string' && map.site_name) || 'News'
  const tagline = (typeof map.site_tagline === 'string' && map.site_tagline) || 'Local news'
  const description =
    (typeof map.site_description === 'string' && map.site_description) ||
    'Stay informed with local news and community updates'
  const title = `${siteName} | ${tagline}`

  return {
    title,
    description,
    icons: SITE_ICONS,
    ...buildSocialMetadata({
      origin,
      title,
      description,
      imageAlt: DEFAULT_OG_IMAGE_ALT,
    }),
  }
}

function readInitialThemeFromSettings(map: SiteSettingsMap): Theme {
  const fromSettings = defaultThemeFromMap(map)
  if (fromSettings) return fromSettings
  return DEFAULT_THEME
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const settingsMap = await loadSiteSettingsMap()
  const initialTheme = readInitialThemeFromSettings(settingsMap)
  const fontClassNames = `${inter.variable} ${playfair.variable}`
  const company = await getCompany()

  return (
    <html
      lang="en"
      data-theme={initialTheme}
      className={`${fontClassNames} scroll-smooth`}
      suppressHydrationWarning
    >
      <head>
        <meta name="format-detection" content="telephone=no" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className={`${inter.className} antialiased bg-bg text-text`}>
        <ThemeProvider initialTheme={initialTheme}>
          <CompanyProvider company={company}>
            <ToastProvider>
              <ConfirmDialogProvider>
                <AuthProvider>{children}</AuthProvider>
              </ConfirmDialogProvider>
            </ToastProvider>
          </CompanyProvider>
        </ThemeProvider>
        <SpeedInsights />
      </body>
    </html>
  )
}