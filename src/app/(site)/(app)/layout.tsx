import { Suspense } from 'react'
import AuthMessage from '@/components/auth/AuthMessage'

/** Authenticated and interactive routes stay fully dynamic (tenant cookies, auth). */
export const dynamic = 'force-dynamic'

export default function DynamicAppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <AuthMessage />
      </Suspense>
    </>
  )
}