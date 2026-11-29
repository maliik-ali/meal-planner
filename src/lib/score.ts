import { defaultMembers } from '../data/family'
import type { MealLog, MealSlot, Member, Nutrition, Recipe, WeekPlan } from './types'
import {
  addNutrition,
  chaiNutrition,
  eatsAtSchool,
  fruitNutrition,
  mealNutrition,
  MILK_GLASS,
  schoolNutrition,
  zeroNutrition,
} from './nutrition'

export interface MemberDay {
  member: Member
  total: Nutrition
  score: number
  proteinRatio: number
  calorieRatio: number
}

export interface DayReport {
  date: string
  members: MemberDay[]
  average: number
  label: 'healthy' | 'ok' | 'limit' | 'empty'
  reason: string
}

export interface WeekReport {
  mode: 'plan' | 'logged'
  days: DayReport[]
  healthyDays: number
  scoredDays: number
  weekScore: number | null
}

function caloriePoints(member: Member, ratio: number): number {
  const [low, high, low2, high2] = member.schoolLunchWeekdays
    ? [0.72, 1.28, 0.6, 1.45]
    : member.weightLoss
      ? [0.8, 1.05, 0.68, 1.18]
      : [0.85, 1.18, 0.7, 1.35]
  if (ratio >= low && ratio <= high) return 30
  if (ratio >= low2 && ratio <= high2) return 18
  return 6
}

export function memberScore(member: Member, total: Nutrition): number {
  const proteinRatio = member.proteinTarget > 0 ? total.protein / member.proteinTarget : 1
  let proteinPoints = 45 * Math.min(1, proteinRatio)
  if (member.weightLoss && proteinRatio < 0.85) proteinPoints = Math.min(proteinPoints, 28)
  const calorieRatio = member.calorieTarget > 0 ? total.kcal / member.calorieTarget : 1
  const sugarRatio = member.sugarLimit > 0 ? total.sugar / member.sugarLimit : 0
  const sugarPoints = sugarRatio <= 1 ? 25 : sugarRatio <= 1.25 ? 12 : 0
  return Math.round(proteinPoints + caloriePoints(member, calorieRatio) + sugarPoints)
}

function recipeById(recipes: Recipe[], id: string | undefined): Recipe | undefined {
  if (!id) return undefined
  return recipes.find((recipe) => recipe.id === id)
}

function loggedNutrition(
  member: Member,
  log: MealLog,
  recipes: Recipe[],
  planMeal: Recipe | undefined,
  sugar: 'none' | 'half' | 'full',
): Nutrition {
  if (log.status === 'skipped') return zeroNutrition()
  if (log.slot === 'school') return schoolNutrition(member)
  if (log.slot === 'fruit') return fruitNutrition(member)
  if (log.slot === 'chai') return chaiNutrition(member, sugar)
  if (log.slot === 'milk') return MILK_GLASS
  if (log.status === 'other') {
    if (log.nutrition) return log.nutrition
    const other = recipeById(recipes, log.recipeId)
    if (other && (log.slot === 'breakfast' || log.slot === 'lunch' || log.slot === 'dinner')) {
      return mealNutrition(member, other, log.slot)
    }
    return zeroNutrition()
  }
  if (log.slot === 'breakfast' || log.slot === 'lunch' || log.slot === 'dinner') {
    const recipe = planMeal ?? recipeById(recipes, log.recipeId)
    if (!recipe) return zeroNutrition()
    return mealNutrition(member, recipe, log.slot)
  }
  return zeroNutrition()
}

function planIntake(
  member: Member,
  date: string,
  day: WeekPlan['days'][number],
  recipes: Recipe[],
  sugar: 'none' | 'half' | 'full',
): Nutrition {
  let total = zeroNutrition()
  const slots: MealSlot[] = ['breakfast', 'lunch', 'dinner']
  for (const slot of slots) {
    if (eatsAtSchool(member, date, slot)) {
      total = addNutrition(total, schoolNutrition(member))
      continue
    }
    const recipe = recipeById(recipes, day[slot].recipeId)
    if (recipe) total = addNutrition(total, mealNutrition(member, recipe, slot))
  }
  total = addNutrition(total, fruitNutrition(member))
  total = addNutrition(total, chaiNutrition(member, sugar))
  return total
}

function loggedIntake(
  member: Member,
  date: string,
  day: WeekPlan['days'][number] | undefined,
  logs: MealLog[],
  recipes: Recipe[],
  sugar: 'none' | 'half' | 'full',
): Nutrition | null {
  const mine = logs.filter(
    (log) => log.memberId === member.id && log.date === date && log.deletedAt == null,
  )
  if (mine.length === 0) return null
  let total = zeroNutrition()
  for (const log of mine) {
    const slot = log.slot === 'breakfast' || log.slot === 'lunch' || log.slot === 'dinner' ? log.slot : null
    const planned = slot && day ? recipeById(recipes, day[slot].recipeId) : undefined
    total = addNutrition(total, loggedNutrition(member, log, recipes, planned, sugar))
  }
  return total
}

function dayLabel(rows: MemberDay[]): { label: DayReport['label']; reason: string } {
  if (rows.length === 0) {
    return { label: 'empty', reason: 'Nothing logged yet.' }
  }
  const lowProtein = rows.find((row) => row.member.weightLoss && row.proteinRatio < 0.85)
  const highSugar = rows.find((row) => row.total.sugar > row.member.sugarLimit)
  const allStrong = rows.every((row) => row.score >= 82)
  const allOk = rows.every((row) => row.score >= 58)
  if (allStrong && !lowProtein && !highSugar) {
    return { label: 'healthy', reason: 'Protein, portions, and sugars land in a good range.' }
  }
  if (lowProtein) {
    return {
      label: 'ok',
      reason: `${lowProtein.member.name}’s protein is under target. A glass of milk would help.`,
    }
  }
  if (highSugar) {
    return {
      label: 'ok',
      reason: 'Sugars are over the line. Fruit and milk count, and so does extra sugar in chai.',
    }
  }
  if (allOk) return { label: 'ok', reason: 'Close to the targets. Fine for a day, not the pattern to repeat all week.' }
  return { label: 'limit', reason: 'The day is well off the targets. Look at portions and what was swapped in.' }
}

export function summarizeWeek(input: {
  plan: WeekPlan
  members: Member[]
  recipes: Recipe[]
  logs: MealLog[]
  sugar: 'none' | 'half' | 'full'
  mode: 'plan' | 'logged'
}): WeekReport {
  const members = input.members.filter((member) => member.deletedAt == null)
  const days = input.plan.days.map((day) => {
    const rows: MemberDay[] = []
    for (const member of members) {
      const total =
        input.mode === 'plan'
          ? planIntake(member, day.date, day, input.recipes, input.sugar)
          : loggedIntake(member, day.date, day, input.logs, input.recipes, input.sugar)
      if (!total) continue
      const proteinRatio = member.proteinTarget > 0 ? total.protein / member.proteinTarget : 1
      const calorieRatio = member.calorieTarget > 0 ? total.kcal / member.calorieTarget : 1
      rows.push({
        member,
        total,
        score: memberScore(member, total),
        proteinRatio,
        calorieRatio,
      })
    }
    const average = rows.length === 0 ? 0 : Math.round(rows.reduce((sum, row) => sum + row.score, 0) / rows.length)
    const labelled = dayLabel(rows)
    return {
      date: day.date,
      members: rows,
      average: rows.length === 0 ? 0 : average,
      label: labelled.label,
      reason: labelled.reason,
    }
  })
  const scored = days.filter((day) => day.label !== 'empty')
  const weekScore =
    scored.length === 0 ? null : Math.round(scored.reduce((sum, day) => sum + day.average, 0) / scored.length)
  return {
    mode: input.mode,
    days,
    healthyDays: days.filter((day) => day.label === 'healthy').length,
    scoredDays: scored.length,
    weekScore,
  }
}

export function activeMembers(members: Member[]): Member[] {
  return members.filter((member) => member.deletedAt == null).sort((a, b) => a.sortOrder - b.sortOrder)
}

export function suggestTargets(role: Member['role']): ReturnType<typeof defaultMembers>[number] | undefined {
  return defaultMembers().find((member) => member.role === role)
}
