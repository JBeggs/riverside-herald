import { describe, expect, it } from 'vitest'
import { formatBusinessHours, hasConfiguredBusinessHours } from './business-hours'

describe('formatBusinessHours', () => {
  it('returns null for null, undefined, and empty object', () => {
    expect(formatBusinessHours(null)).toBeNull()
    expect(formatBusinessHours(undefined)).toBeNull()
    expect(formatBusinessHours({})).toBeNull()
  })

  it('returns null when every day entry is empty or malformed', () => {
    expect(
      formatBusinessHours({
        monday: {},
        tuesday: '',
        wednesday: { open: '09:00' },
        thursday: { hours: '   ' },
      })
    ).toBeNull()
    expect(hasConfiguredBusinessHours({ monday: {}, sunday: '' })).toBe(false)
  })

  it('renders a full week when at least one day has real hours', () => {
    const result = formatBusinessHours({
      monday: { open: '09:00', close: '17:00' },
      tuesday: { closed: true },
      wednesday: '10:00 am to 6:00 pm',
      sunday: 'closed',
    })

    expect(result).not.toBeNull()
    expect(result).toHaveLength(7)
    expect(result?.[0]).toEqual({ day: 'Monday', hours: '09:00 - 17:00' })
    expect(result?.[1]).toEqual({ day: 'Tuesday', hours: 'Closed' })
    expect(result?.[2]).toEqual({ day: 'Wednesday', hours: '10:00 am to 6:00 pm' })
    expect(result?.[6]).toEqual({ day: 'Sunday', hours: 'Closed' })
    expect(result?.[3]).toEqual({ day: 'Thursday', hours: 'Closed' })
  })

  it('supports hours-only object entries', () => {
    const result = formatBusinessHours({
      friday: { hours: 'By appointment' },
    })
    expect(result?.[4]).toEqual({ day: 'Friday', hours: 'By appointment' })
  })
})