import type { Member, MemberRole } from '../lib/types'

const STAMP = '2026-01-01T00:00:00.000Z'

function member(partial: Member): Member {
  return partial
}

export const ROLE_DEFAULTS: Record<
  MemberRole,
  Pick<
    Member,
    | 'calorieTarget'
    | 'proteinTarget'
    | 'sugarLimit'
    | 'waterGoal'
    | 'weightLoss'
    | 'schoolLunchWeekdays'
    | 'chaiCups'
    | 'rotisPerMeal'
    | 'curryScale'
    | 'breakfastScale'
    | 'riceScale'
    | 'fruitScale'
  >
> = {
  man: {
    calorieTarget: 2000,
    proteinTarget: 105,
    sugarLimit: 55,
    waterGoal: 10,
    weightLoss: true,
    schoolLunchWeekdays: false,
    chaiCups: 1,
    rotisPerMeal: 3,
    curryScale: 1.2,
    breakfastScale: 1.2,
    riceScale: 1,
    fruitScale: 1,
  },
  woman: {
    calorieTarget: 1650,
    proteinTarget: 70,
    sugarLimit: 48,
    waterGoal: 8,
    weightLoss: false,
    schoolLunchWeekdays: false,
    chaiCups: 0.5,
    rotisPerMeal: 2,
    curryScale: 1,
    breakfastScale: 1,
    riceScale: 0.75,
    fruitScale: 1,
  },
  child_7_8: {
    calorieTarget: 1500,
    proteinTarget: 32,
    sugarLimit: 48,
    waterGoal: 6,
    weightLoss: false,
    schoolLunchWeekdays: true,
    chaiCups: 0.5,
    rotisPerMeal: 2,
    curryScale: 0.75,
    breakfastScale: 0.85,
    riceScale: 0.6,
    fruitScale: 1,
  },
  child_2_3: {
    calorieTarget: 1100,
    proteinTarget: 18,
    sugarLimit: 34,
    waterGoal: 5,
    weightLoss: false,
    schoolLunchWeekdays: true,
    chaiCups: 0.25,
    rotisPerMeal: 1,
    curryScale: 0.5,
    breakfastScale: 0.55,
    riceScale: 0.35,
    fruitScale: 0.5,
  },
}

export function defaultMembers(now = STAMP): Member[] {
  return [
    member({
      id: 'malik',
      name: 'Malik',
      role: 'man',
      ageYears: null,
      sortOrder: 0,
      updatedAt: now,
      deletedAt: null,
      ...ROLE_DEFAULTS.man,
    }),
    member({
      id: 'samra',
      name: 'Samra',
      role: 'woman',
      ageYears: null,
      sortOrder: 1,
      updatedAt: now,
      deletedAt: null,
      ...ROLE_DEFAULTS.woman,
    }),
    member({
      id: 'kid-8',
      name: '8 years',
      role: 'child_7_8',
      ageYears: 8,
      sortOrder: 2,
      updatedAt: now,
      deletedAt: null,
      ...ROLE_DEFAULTS.child_7_8,
    }),
    member({
      id: 'kid-7',
      name: '7 years',
      role: 'child_7_8',
      ageYears: 7,
      sortOrder: 3,
      updatedAt: now,
      deletedAt: null,
      ...ROLE_DEFAULTS.child_7_8,
      calorieTarget: 1450,
      proteinTarget: 30,
      curryScale: 0.7,
      breakfastScale: 0.8,
    }),
    member({
      id: 'kid-3',
      name: '3 years',
      role: 'child_2_3',
      ageYears: 3,
      sortOrder: 4,
      updatedAt: now,
      deletedAt: null,
      ...ROLE_DEFAULTS.child_2_3,
    }),
    member({
      id: 'kid-2',
      name: '2 years',
      role: 'child_2_3',
      ageYears: 2,
      sortOrder: 5,
      updatedAt: now,
      deletedAt: null,
      ...ROLE_DEFAULTS.child_2_3,
      calorieTarget: 1000,
      proteinTarget: 16,
      sugarLimit: 30,
      waterGoal: 4,
      curryScale: 0.45,
      breakfastScale: 0.5,
      riceScale: 0.3,
    }),
  ]
}
