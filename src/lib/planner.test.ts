import { describe, expect, it } from 'vitest'
import { defaultMembers } from '../data/family'
import { RECIPES } from '../data/recipes'
import { weekStartFrom } from './dates'
import { mealNutrition } from './nutrition'
import { generateWeek, swapBlockReason } from './planner'
import { memberScore, summarizeWeek } from './score'
import { buildShoppingList } from './shopping'
import type { Recipe } from './types'

const WEEK = '2026-11-23'

function plan(seed: number, previous?: ReturnType<typeof generateWeek>) {
  return generateWeek({
    weekStart: WEEK,
    recipes: RECIPES,
    seed,
    previous,
    now: '2026-11-23T08:00:00.000Z',
  })
}

function recipe(id: string): Recipe {
  const found = RECIPES.find((item) => item.id === id)
  if (!found) throw new Error(id)
  return found
}

describe('recipe library', () => {
  it('has at least 40 dishes, all cookable in 30 minutes', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(40)
    for (const item of RECIPES) {
      expect(item.cookMinutes).toBeLessThanOrEqual(30)
      expect(item.cookMinutes).toBeGreaterThan(0)
      expect(item.steps.length).toBeGreaterThan(0)
      expect(item.ingredients.length).toBeGreaterThan(0)
    }
    const ids = new Set(RECIPES.map((item) => item.id))
    expect(ids.size).toBe(RECIPES.length)
  })

  it('keeps nutrition close to protein, carbs, and fat', () => {
    for (const item of RECIPES) {
      const predicted = item.nutrition.protein * 4 + item.nutrition.carbs * 4 + item.nutrition.fat * 9
      const diff = Math.abs(predicted - item.nutrition.kcal)
      expect(diff, item.id).toBeLessThanOrEqual(Math.max(35, item.nutrition.kcal * 0.12))
      expect(item.nutrition.sugar, item.id).toBeLessThanOrEqual(item.nutrition.carbs + 0.6)
    }
  })
})

describe('weekly plan', () => {
  it('is deterministic and starts on the Monday of a Berlin Sunday', () => {
    expect(weekStartFrom('2026-11-29')).toBe(WEEK)
    const first = plan(1)
    const second = plan(1)
    expect(second).toEqual(first)
    expect(first.days).toHaveLength(7)
    expect(first.days[0]?.date).toBe(WEEK)
    expect(first.days[6]?.date).toBe('2026-11-29')
  })

  it('keeps rice to once, varies proteins, and skips limit meals', () => {
    for (const seed of [1, 2, 3, 4, 8]) {
      const week = plan(seed)
      const mains = week.days.flatMap((day) => [day.lunch, day.dinner])
      const breakfasts = week.days.map((day) => day.breakfast)
      const chosen = [...mains, ...breakfasts].map((meal) => recipe(meal.recipeId))
      const rice = chosen.filter((item) => item.carb === 'rice')
      expect(rice, `seed ${seed}`).toHaveLength(1)
      expect(chosen.every((item) => item.badge !== 'limit')).toBe(true)
      expect(chosen.every((item) => item.cookMinutes <= 30)).toBe(true)
      const lunchDinner = mains.map((meal) => recipe(meal.recipeId))
      expect(lunchDinner.every((item) => item.hasVegetables)).toBe(true)
      const count = (protein: string) => lunchDinner.filter((item) => item.protein === protein).length
      expect(count('chicken')).toBeGreaterThanOrEqual(2)
      expect(count('chicken')).toBeLessThanOrEqual(4)
      expect(count('fish')).toBe(1)
      expect(count('beef')).toBe(1)
      expect(count('daal') + count('chana')).toBeGreaterThanOrEqual(4)
      expect(count('eggs')).toBeGreaterThanOrEqual(1)
      expect(count('veg')).toBeGreaterThanOrEqual(1)
      const mainIds = lunchDinner.map((item) => item.id)
      expect(new Set(mainIds).size).toBe(mainIds.length)
    }
  })

  it('keeps locked meals when regenerating', () => {
    const first = plan(1)
    const locked = structuredClone(first)
    locked.days[0]!.lunch.locked = true
    const next = plan(2, locked)
    expect(next.days[0]?.lunch.recipeId).toBe(first.days[0]?.lunch.recipeId)
    expect(next.days[0]?.lunch.locked).toBe(true)
    expect(next.days[1]?.dinner.recipeId).not.toBe('')
  })

  it('blocks a second rice meal', () => {
    const week = plan(1)
    const rice = RECIPES.find((item) => item.carb === 'rice')
    expect(rice).toBeTruthy()
    const reason = swapBlockReason(week, RECIPES, week.days[0]!.date, 'dinner', rice!.id)
    expect(reason).toMatch(/Rice is already/)
  })
})

describe('scores and shopping', () => {
  it('scores a followed week and shops for home eaters', () => {
    const week = plan(1)
    const members = defaultMembers()
    const report = summarizeWeek({
      plan: week,
      members,
      recipes: RECIPES,
      logs: [],
      sugar: 'half',
      mode: 'plan',
    })
    expect(report.scoredDays).toBe(7)
    expect(report.healthyDays).toBeGreaterThanOrEqual(3)
    expect(report.weekScore).toBeGreaterThanOrEqual(70)
    const malik = members[0]!
    const monday = report.days[0]!
    const malikMonday = monday.members.find((row) => row.member.id === 'malik')
    expect(malikMonday).toBeTruthy()
    expect(malikMonday!.total.kcal).toBeGreaterThan(1600)
    expect(malikMonday!.total.kcal).toBeLessThan(2300)
    expect(memberScore(malik, malikMonday!.total)).toBe(malikMonday!.score)

    const lines = buildShoppingList({ plan: week, members, recipes: RECIPES, sugar: 'half' })
    const chicken = lines.find((line) => line.label === 'Chicken breast')
    const atta = lines.find((line) => line.label === 'Whole wheat chapati atta')
    expect(chicken && chicken.grams).toBeGreaterThan(500)
    expect(atta && atta.grams).toBeGreaterThan(1000)
  })

  it('adds roti on top of a curry portion', () => {
    const malik = defaultMembers()[0]!
    const karahi = recipe('chicken-karahi')
    const plate = mealNutrition(malik, karahi, 'lunch')
    expect(plate.kcal).toBeGreaterThan(karahi.nutrition.kcal * malik.curryScale)
    expect(plate.protein).toBeGreaterThan(30)
  })
})
