const MEAL_SLOTS = ['breakfast', 'lunch', 'dinner'] as const

export function parseIso(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

export function toIso(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function addDays(iso: string, days: number): string {
  const date = parseIso(iso)
  date.setUTCDate(date.getUTCDate() + days)
  return toIso(date)
}

export function weekStartFrom(iso: string): string {
  const date = parseIso(iso)
  const dow = date.getUTCDay()
  const delta = dow === 0 ? -6 : 1 - dow
  return addDays(iso, delta)
}

export function isWeekday(iso: string): boolean {
  const dow = parseIso(iso).getUTCDay()
  return dow >= 1 && dow <= 5
}

export function berlinToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function berlinHour(now = new Date()): number {
  const hour = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin',
    hour: 'numeric',
    hourCycle: 'h23',
  }).format(now)
  return Number(hour)
}

export function formatPretty(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(parseIso(iso))
}

export function formatShort(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(parseIso(iso))
}

export function weekdayShort(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(parseIso(iso))
}

export function weekdayLetter(iso: string): string {
  return weekdayShort(iso).slice(0, 1)
}

export function dayNumber(iso: string): string {
  return String(parseIso(iso).getUTCDate())
}

export function focusSlot(hour: number): (typeof MEAL_SLOTS)[number] {
  if (hour < 8) return 'breakfast'
  if (hour < 14) return 'lunch'
  return 'dinner'
}

export function slotLabel(slot: string): string {
  if (slot === 'breakfast') return 'Breakfast'
  if (slot === 'lunch') return 'Lunch'
  if (slot === 'dinner') return 'Dinner'
  if (slot === 'school') return 'School lunch'
  if (slot === 'fruit') return 'Fruit'
  if (slot === 'chai') return 'Chai'
  if (slot === 'milk') return 'Milk'
  return slot
}

export function slotTime(slot: string): string {
  if (slot === 'breakfast') return '7:00'
  if (slot === 'lunch') return 'Lunch'
  if (slot === 'dinner') return '5:00'
  return ''
}
