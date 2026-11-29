export type MealSlot = 'breakfast' | 'lunch' | 'dinner'

export type LogSlot = MealSlot | 'school' | 'fruit' | 'chai' | 'milk'

export type Badge = 'healthy' | 'ok' | 'limit'

export type Protein =
  | 'chicken'
  | 'beef'
  | 'mutton'
  | 'fish'
  | 'daal'
  | 'chana'
  | 'eggs'
  | 'veg'
  | 'dairy'

export type Carb = 'roti' | 'rice' | 'oats' | 'besan' | 'none'

export type Aisle = 'protein' | 'veg' | 'fruit' | 'dairy' | 'pantry'

export type MemberRole = 'man' | 'woman' | 'child_7_8' | 'child_2_3'

export type ChaiSugar = 'none' | 'half' | 'full'

export type LogStatus = 'planned' | 'other' | 'skipped'

export interface Nutrition {
  kcal: number
  protein: number
  carbs: number
  fat: number
  sugar: number
  fiber: number
}

export interface Ingredient {
  item: string
  grams: number
  aisle: Aisle
  eachGrams?: number
  eachLabel?: string
  dry?: boolean
}

export interface Recipe {
  id: string
  name: string
  builtIn: boolean
  mealSlots: MealSlot[]
  protein: Protein
  carb: Carb
  cookMinutes: number
  summary: string
  ingredients: Ingredient[]
  steps: string[]
  nutrition: Nutrition
  badge: Badge
  badgeReason: string
  tip?: string
  hasVegetables: boolean
  includeInPlan: boolean
  updatedAt: string
  deletedAt: string | null
}

export interface Member {
  id: string
  name: string
  role: MemberRole
  ageYears: number | null
  calorieTarget: number
  proteinTarget: number
  sugarLimit: number
  waterGoal: number
  weightLoss: boolean
  schoolLunchWeekdays: boolean
  chaiCups: number
  rotisPerMeal: number
  curryScale: number
  breakfastScale: number
  riceScale: number
  fruitScale: number
  sortOrder: number
  updatedAt: string
  deletedAt: string | null
}

export interface PlannedMeal {
  recipeId: string
  locked: boolean
}

export interface PlanDay {
  date: string
  breakfast: PlannedMeal
  lunch: PlannedMeal
  dinner: PlannedMeal
}

export interface WeekPlan {
  id: string
  seed: number
  days: PlanDay[]
  updatedAt: string
}

export interface MealLog {
  id: string
  date: string
  memberId: string
  slot: LogSlot
  status: LogStatus
  recipeId?: string
  customName?: string
  nutrition?: Nutrition
  updatedAt: string
  deletedAt: string | null
}

export interface WaterLog {
  id: string
  date: string
  memberId: string
  glasses: number
  updatedAt: string
}

export interface Medicine {
  id: string
  memberId: string
  name: string
  dose: string
  time: string
  updatedAt: string
  deletedAt: string | null
}

export interface MedicineLog {
  id: string
  date: string
  medicineId: string
  taken: boolean
  updatedAt: string
}

export interface Preferences {
  chaiSugar: ChaiSugar
  shopChecks: Record<string, boolean>
  updatedAt: string
}

export const BUILTIN_STAMP = '2026-01-01T00:00:00.000Z'

export const DISCLAIMER =
  'Nutrition figures are estimates for home portions, not a lab test and not medical advice. Children’s plates can grow if they are still hungry. Check with a doctor before using this for diabetes, pregnancy, or a strict diet.'
