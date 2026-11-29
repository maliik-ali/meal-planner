import type { Ingredient } from './types'

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export function formatAmount(ingredient: Pick<Ingredient, 'grams' | 'eachGrams' | 'eachLabel' | 'dry'>, grams: number): string {
  if (ingredient.eachGrams && ingredient.eachLabel) {
    const count = grams / ingredient.eachGrams
    const rounded = count >= 10 ? Math.round(count) : Math.round(count * 2) / 2
    const label = rounded === 1 ? ingredient.eachLabel : `${ingredient.eachLabel}s`
    return `${trimNum(rounded)} ${label}`
  }
  if (grams >= 1000) {
    const kg = Math.round((grams / 1000) * 10) / 10
    return `${trimNum(kg)} kg${ingredient.dry ? ' dry' : ''}`
  }
  const rounded = grams < 20 ? Math.round(grams) : Math.round(grams / 5) * 5
  return `${rounded} g${ingredient.dry ? ' dry' : ''}`
}

export function trimNum(n: number): string {
  return String(Math.round(n * 10) / 10)
}

export function uid(): string {
  return crypto.randomUUID()
}

export function nowIso(): string {
  return new Date().toISOString()
}
