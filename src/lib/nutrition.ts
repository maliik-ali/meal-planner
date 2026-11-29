import type { MealSlot, Member, Nutrition, Recipe } from './types'
import { isWeekday } from './dates'

export const ROTI: Nutrition = {
  kcal: 130,
  protein: 4,
  carbs: 22,
  fat: 3,
  sugar: 0.5,
  fiber: 3,
}

export const FRUIT: Nutrition = {
  kcal: 80,
  protein: 0.4,
  carbs: 19,
  fat: 0.2,
  sugar: 15,
  fiber: 3,
}

export const CHAI_CUP: Nutrition = {
  kcal: 95,
  protein: 7,
  carbs: 10,
  fat: 3,
  sugar: 10,
  fiber: 0,
}

export const TSP_SUGAR: Nutrition = {
  kcal: 16,
  protein: 0,
  carbs: 4,
  fat: 0,
  sugar: 4,
  fiber: 0,
}

export const MILK_GLASS: Nutrition = {
  kcal: 118,
  protein: 8.5,
  carbs: 12,
  fat: 4,
  sugar: 12,
  fiber: 0,
}

export const SCHOOL_LUNCH: Record<'child_7_8' | 'child_2_3', Nutrition> = {
  child_7_8: { kcal: 606, protein: 22, carbs: 80, fat: 22, sugar: 14, fiber: 6 },
  child_2_3: { kcal: 440, protein: 16, carbs: 58, fat: 16, sugar: 10, fiber: 4 },
}

export function zeroNutrition(): Nutrition {
  return { kcal: 0, protein: 0, carbs: 0, fat: 0, sugar: 0, fiber: 0 }
}

export function addNutrition(a: Nutrition, b: Nutrition): Nutrition {
  return {
    kcal: a.kcal + b.kcal,
    protein: a.protein + b.protein,
    carbs: a.carbs + b.carbs,
    fat: a.fat + b.fat,
    sugar: a.sugar + b.sugar,
    fiber: a.fiber + b.fiber,
  }
}

export function scaleNutrition(n: Nutrition, factor: number): Nutrition {
  return {
    kcal: n.kcal * factor,
    protein: n.protein * factor,
    carbs: n.carbs * factor,
    fat: n.fat * factor,
    sugar: n.sugar * factor,
    fiber: n.fiber * factor,
  }
}

export function eatsAtSchool(member: Member, date: string, slot: MealSlot): boolean {
  return slot === 'lunch' && member.schoolLunchWeekdays && isWeekday(date)
}

export function mealFactor(member: Member, recipe: Recipe, slot: MealSlot): number {
  if (slot === 'breakfast') return member.breakfastScale
  if (recipe.carb === 'rice') return member.riceScale
  return member.curryScale
}

export function mealNutrition(member: Member, recipe: Recipe, slot: MealSlot): Nutrition {
  const base = scaleNutrition(recipe.nutrition, mealFactor(member, recipe, slot))
  if (slot !== 'breakfast' && recipe.carb === 'roti') {
    return addNutrition(base, scaleNutrition(ROTI, member.rotisPerMeal))
  }
  return base
}

export function chaiNutrition(member: Member, sugar: 'none' | 'half' | 'full'): Nutrition {
  const cups = scaleNutrition(CHAI_CUP, member.chaiCups)
  const tsp = sugar === 'none' ? 0 : sugar === 'half' ? 0.5 : 1
  return addNutrition(cups, scaleNutrition(TSP_SUGAR, tsp * member.chaiCups))
}

export function fruitNutrition(member: Member): Nutrition {
  return scaleNutrition(FRUIT, member.fruitScale)
}

export function schoolNutrition(member: Member): Nutrition {
  if (member.role === 'child_2_3') return SCHOOL_LUNCH.child_2_3
  if (member.role === 'child_7_8') return SCHOOL_LUNCH.child_7_8
  return SCHOOL_LUNCH.child_7_8
}

function prettyHalf(n: number): string {
  const halves = Math.round(n * 2)
  const whole = Math.floor(halves / 2)
  const rem = halves % 2
  if (whole === 0 && rem === 1) return '½'
  if (rem === 0) return String(whole)
  return `${whole}½`
}

function bowl(scale: number): string {
  if (scale >= 1.15) return 'a full bowl'
  if (scale >= 0.85) return '1 bowl'
  if (scale >= 0.6) return '¾ bowl'
  return '½ bowl'
}

function cupPhrase(scale: number): string {
  if (scale >= 0.9) return '1 cup'
  if (scale >= 0.7) return '¾ cup'
  if (scale >= 0.45) return '½ cup'
  return '⅓ cup'
}

export function plateLabel(member: Member, recipe: Recipe, slot: MealSlot): string {
  if (slot === 'breakfast') {
    if (member.breakfastScale >= 1.15) return 'Large plate'
    if (member.breakfastScale >= 0.85) return 'Regular plate'
    if (member.breakfastScale >= 0.6) return 'Small plate'
    return 'Half plate'
  }
  if (recipe.carb === 'rice') return `${cupPhrase(member.riceScale)} + salad`
  if (recipe.carb === 'roti') {
    const rotis = member.rotisPerMeal
    const word = Math.abs(rotis - 1) < 0.01 ? 'roti' : 'rotis'
    return `${prettyHalf(rotis)} ${word} + ${bowl(member.curryScale)}`
  }
  return bowl(member.curryScale)
}

export function fmt(n: number): string {
  return String(Math.round(n))
}

export function roleLabel(role: Member['role']): string {
  if (role === 'man') return 'Adult man'
  if (role === 'woman') return 'Adult woman'
  if (role === 'child_7_8') return 'Child, 7–8'
  return 'Child, 2–3'
}
