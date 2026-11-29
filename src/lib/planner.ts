import { addDays, formatPretty } from './dates'
import { hashString, mulberry32 } from './random'
import type { MealSlot, PlanDay, PlannedMeal, Protein, Recipe, WeekPlan } from './types'

export interface PatternSlot {
  protein: Protein
  rice?: boolean
}

/** Lunch, dinner, repeated for Monday–Sunday. Rice only on a weekend chicken slot. */
export const PATTERNS: PatternSlot[][] = [
  [
    { protein: 'chicken' },
    { protein: 'daal' },
    { protein: 'fish' },
    { protein: 'veg' },
    { protein: 'chicken' },
    { protein: 'eggs' },
    { protein: 'beef' },
    { protein: 'veg' },
    { protein: 'daal' },
    { protein: 'chana' },
    { protein: 'chicken', rice: true },
    { protein: 'eggs' },
    { protein: 'daal' },
    { protein: 'chana' },
  ],
  [
    { protein: 'daal' },
    { protein: 'chicken' },
    { protein: 'veg' },
    { protein: 'fish' },
    { protein: 'eggs' },
    { protein: 'chicken' },
    { protein: 'veg' },
    { protein: 'beef' },
    { protein: 'chana' },
    { protein: 'daal' },
    { protein: 'eggs' },
    { protein: 'daal' },
    { protein: 'chicken', rice: true },
    { protein: 'chana' },
  ],
  [
    { protein: 'chana' },
    { protein: 'daal' },
    { protein: 'chicken' },
    { protein: 'eggs' },
    { protein: 'veg' },
    { protein: 'beef' },
    { protein: 'daal' },
    { protein: 'chicken' },
    { protein: 'eggs' },
    { protein: 'chana' },
    { protein: 'chicken', rice: true },
    { protein: 'veg' },
    { protein: 'fish' },
    { protein: 'daal' },
  ],
]

const SLOTS: MealSlot[] = ['lunch', 'dinner']

function pickFrom<T>(items: T[], rng: () => number): T | undefined {
  if (items.length === 0) return undefined
  const index = Math.floor(rng() * items.length)
  return items[index]
}

function eligible(recipe: Recipe): boolean {
  return (
    recipe.deletedAt == null &&
    recipe.includeInPlan &&
    recipe.badge !== 'limit' &&
    recipe.cookMinutes <= 30
  )
}

function pickMain(
  recipes: Recipe[],
  spec: PatternSlot,
  slot: MealSlot,
  used: Set<string>,
  rng: () => number,
  forcePlainChicken: boolean,
): Recipe {
  const wantRice = Boolean(spec.rice) && !forcePlainChicken
  const pool = recipes.filter((recipe) => {
    if (!eligible(recipe)) return false
    if (!recipe.mealSlots.includes(slot)) return false
    if (wantRice) return recipe.carb === 'rice'
    if (recipe.carb === 'rice') return false
    return recipe.protein === spec.protein
  })
  const fresh = pool.filter((recipe) => !used.has(recipe.id))
  const choice = pickFrom(fresh.length > 0 ? fresh : pool, rng)
  if (!choice) {
    throw new Error(`No recipe for ${spec.protein} ${slot} rice=${String(wantRice)}`)
  }
  used.add(choice.id)
  return choice
}

function pickBreakfast(recipes: Recipe[], used: Set<string>, rng: () => number): Recipe {
  const pool = recipes.filter(
    (recipe) =>
      eligible(recipe) &&
      recipe.badge === 'healthy' &&
      recipe.mealSlots.includes('breakfast') &&
      recipe.carb !== 'rice',
  )
  const fresh = pool.filter((recipe) => !used.has(recipe.id))
  const choice = pickFrom(fresh.length > 0 ? fresh : pool, rng)
  if (!choice) throw new Error('No breakfast recipe')
  used.add(choice.id)
  return choice
}

export function generateWeek(input: {
  weekStart: string
  recipes: Recipe[]
  seed: number
  previous?: WeekPlan | null
  now?: string
}): WeekPlan {
  const rng = mulberry32(hashString(`${input.weekStart}:${input.seed}`))
  const pattern = PATTERNS[Math.abs(input.seed) % PATTERNS.length] ?? PATTERNS[0]
  const previous = input.previous?.id === input.weekStart ? input.previous : null
  const used = new Set<string>()

  const lockedRice = (previous?.days ?? []).some((day) =>
    (['breakfast', 'lunch', 'dinner'] as const).some((slot) => {
      if (!day[slot].locked) return false
      return input.recipes.some((recipe) => recipe.id === day[slot].recipeId && recipe.carb === 'rice')
    }),
  )

  const days: PlanDay[] = []
  for (let index = 0; index < 7; index += 1) {
    const date = addDays(input.weekStart, index)
    const prior = previous?.days[index]
    const breakfast = lockedMeal(prior?.breakfast, input.recipes)
      ? prior!.breakfast
      : { recipeId: pickBreakfast(input.recipes, used, rng).id, locked: false }
    if (breakfast.locked) used.add(breakfast.recipeId)

    const meals: Partial<Record<MealSlot, PlannedMeal>> = {}
    SLOTS.forEach((slot, slotIndex) => {
      const spec = pattern[index * 2 + slotIndex]
      const existing = prior?.[slot]
      if (!spec) return
      if (existing && lockedMeal(existing, input.recipes)) {
        meals[slot] = existing
        used.add(existing.recipeId)
        return
      }
      const recipe = pickMain(input.recipes, spec, slot, used, rng, lockedRice && Boolean(spec.rice))
      meals[slot] = { recipeId: recipe.id, locked: false }
    })

    days.push({
      date,
      breakfast,
      lunch: meals.lunch ?? breakfast,
      dinner: meals.dinner ?? breakfast,
    })
  }

  return {
    id: input.weekStart,
    seed: input.seed,
    days,
    updatedAt: input.now ?? new Date().toISOString(),
  }
}

function lockedMeal(meal: PlannedMeal | undefined, recipes: Recipe[]): boolean {
  if (!meal?.locked) return false
  return recipes.some((recipe) => recipe.id === meal.recipeId)
}

export function swapBlockReason(
  plan: WeekPlan,
  recipes: Recipe[],
  date: string,
  slot: MealSlot,
  recipeId: string,
): string | null {
  const recipe = recipes.find((item) => item.id === recipeId)
  if (!recipe) return 'That dish is not in the library.'
  if (recipe.carb !== 'rice') return null
  for (const day of plan.days) {
    for (const key of ['breakfast', 'lunch', 'dinner'] as const) {
      if (day.date === date && key === slot) continue
      const other = recipes.find((item) => item.id === day[key].recipeId)
      if (other?.carb === 'rice') {
        return `Rice is already on ${formatPretty(day.date)} ${key}. Swap that meal first — rice stays once a week.`
      }
    }
  }
  return null
}

export function findRice(plan: WeekPlan, recipes: Recipe[]): { date: string; slot: MealSlot; name: string } | null {
  for (const day of plan.days) {
    for (const slot of ['breakfast', 'lunch', 'dinner'] as const) {
      const recipe = recipes.find((item) => item.id === day[slot].recipeId)
      if (recipe?.carb === 'rice') return { date: day.date, slot, name: recipe.name }
    }
  }
  return null
}
