const DAYS_OF_WEEK = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const

const DAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const

export type BusinessHoursDayDisplay = {
  day: string
  hours: string
}

export function isConfiguredBusinessHoursDay(dayData: unknown): boolean {
  if (dayData == null) return false

  if (typeof dayData === 'string') {
    return dayData.trim() !== ''
  }

  if (typeof dayData === 'object') {
    const record = dayData as { open?: string; close?: string; closed?: boolean; hours?: string }
    if (record.closed) return true
    if (record.open && record.close) return true
    if (typeof record.hours === 'string' && record.hours.trim() !== '') return true
  }

  return false
}

export function hasConfiguredBusinessHours(hours?: Record<string, unknown> | null): boolean {
  if (!hours || typeof hours !== 'object') return false
  return DAYS_OF_WEEK.some((day) => isConfiguredBusinessHoursDay(hours[day]))
}

export function formatBusinessHours(
  hours?: Record<string, unknown> | null
): BusinessHoursDayDisplay[] | null {
  if (!hours || typeof hours !== 'object') return null
  if (!hasConfiguredBusinessHours(hours)) return null

  return DAYS_OF_WEEK.map((day, index) => {
    const dayData = hours[day]

    if (dayData && typeof dayData === 'object') {
      const record = dayData as { open?: string; close?: string; closed?: boolean; hours?: string }
      if (record.open && record.close) {
        return {
          day: DAY_NAMES[index],
          hours: `${record.open} - ${record.close}`,
        }
      }
      if (record.closed) {
        return {
          day: DAY_NAMES[index],
          hours: 'Closed',
        }
      }
      if (typeof record.hours === 'string' && record.hours.trim() !== '') {
        return {
          day: DAY_NAMES[index],
          hours: record.hours,
        }
      }
    }

    if (typeof dayData === 'string' && dayData.trim() !== '') {
      const displayHours = dayData.toLowerCase() === 'closed' ? 'Closed' : dayData
      return {
        day: DAY_NAMES[index],
        hours: displayHours,
      }
    }

    return {
      day: DAY_NAMES[index],
      hours: 'Closed',
    }
  })
}