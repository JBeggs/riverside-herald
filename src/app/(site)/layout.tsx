import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'

/** Chrome wrapper for standard site pages (article pages ISR-cache under this layout). */
export default function SiteChromeLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex min-h-0 flex-1 flex-col">{children}</main>
      <Footer />
    </div>
  )
}