export const PLATFORM_CONTACT_EMAIL = 'django.python.pro@gmail.com'
export const CUSTOM_CONTACT_EMAIL_SETTING = 'custom_contact_email_enabled'

export function isCustomContactEmailEnabled(map: Record<string, unknown>): boolean {
  return String(map[CUSTOM_CONTACT_EMAIL_SETTING] ?? '').toLowerCase() === 'true'
}

export function resolvePublicContactEmail(dbEmail: string, map: Record<string, unknown>): string {
  const trimmed = dbEmail.trim()
  if (isCustomContactEmailEnabled(map)) {
    return trimmed || PLATFORM_CONTACT_EMAIL
  }
  // Match footer: use site settings contact_email when configured.
  if (trimmed) {
    return trimmed
  }
  return PLATFORM_CONTACT_EMAIL
}
