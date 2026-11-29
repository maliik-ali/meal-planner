import { addDays } from './dates'
import type { MedicineLog } from './types'

export function medicineStreak(medicineId: string, logs: MedicineLog[], today: string): number {
  const taken = new Set(
    logs.filter((log) => log.medicineId === medicineId && log.taken).map((log) => log.date),
  )
  let cursor = taken.has(today) ? today : addDays(today, -1)
  if (!taken.has(cursor)) return 0
  let count = 0
  while (taken.has(cursor) && count < 400) {
    count += 1
    cursor = addDays(cursor, -1)
  }
  return count
}

export function logKey(date: string, memberId: string, slot: string): string {
  return `${date}|${memberId}|${slot}`
}
