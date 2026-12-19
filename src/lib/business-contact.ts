/** Normalize user-entered URLs for tel: and https: links. */
export function normalizeWebsiteUrl(url?: string | null): string | null {
  const trimmed = String(url ?? '').trim()
  if (!trimmed) return null
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function normalizeTelHref(phone?: string | null): string | null {
  const trimmed = String(phone ?? '').trim()
  if (!trimmed) return null
  return `tel:${trimmed.replace(/\s+/g, '')}`
}

/**
 * WhatsApp from social_links.whatsapp (URL, wa.me path, or digits/handle).
 */
export function resolveWhatsAppUrl(socialLinks?: Record<string, string> | null): string | null {
  const raw = String(socialLinks?.whatsapp ?? '').trim()
  if (!raw) return null
  if (/^https?:\/\//i.test(raw)) return raw
  if (raw.includes('wa.me/')) {
    return raw.startsWith('http') ? raw : `https://${raw.replace(/^\/+/, '')}`
  }
  const digits = raw.replace(/\D/g, '')
  if (digits.length >= 8) return `https://wa.me/${digits}`
  const handle = raw.replace(/^@/, '').trim()
  if (handle) return `https://wa.me/${encodeURIComponent(handle)}`
  return null
}

export function formatBusinessLocality(
  suburb?: string | null,
  city?: string | null,
  province?: string | null,
): string | null {
  const sub = String(suburb ?? '').trim()
  const c = String(city ?? '').trim()
  const prov = String(province ?? '').trim()

  if (sub && c) return prov ? `${sub}, ${c}, ${prov}` : `${sub}, ${c}`
  if (sub) return prov ? `${sub}, ${prov}` : sub
  if (c) return prov ? `${c}, ${prov}` : c
  if (prov) return prov
  return null
}