import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  enqueue,
  putLog,
  putMedicine,
  putMedicineLog,
  putMember,
  putPreferences,
  putRecipe,
  putWater,
  putWeek,
  readSnapshot,
} from './db'
import type {
  MealLog,
  Medicine,
  MedicineLog,
  Member,
  MemberRole,
  Preferences,
  Recipe,
  WaterLog,
  WeekPlan,
} from './types'

let client: SupabaseClient | null | undefined

export function supabaseEnv(): { url: string; key: string } | null {
  const url = import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  if (!url || !key) return null
  return { url, key }
}

export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client
  const env = supabaseEnv()
  client = env
    ? createClient(env.url, env.key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null
  return client
}

function num(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function iso(value: unknown): string {
  if (typeof value === 'string' && value) return value
  return new Date().toISOString()
}

function nullableIso(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null
}

function isNewer(remote: string, local: string | undefined): boolean {
  if (!local) return true
  return Date.parse(remote) > Date.parse(local)
}

function asRole(value: unknown): MemberRole {
  if (value === 'man' || value === 'woman' || value === 'child_7_8' || value === 'child_2_3') return value
  return 'woman'
}

function memberFromRow(row: Record<string, unknown>): Member {
  return {
    id: str(row.id),
    name: str(row.name, 'Family'),
    role: asRole(row.role),
    ageYears: row.age_years == null ? null : num(row.age_years),
    calorieTarget: num(row.calorie_target, 1600),
    proteinTarget: num(row.protein_target, 50),
    sugarLimit: num(row.sugar_limit, 40),
    waterGoal: num(row.water_goal, 8),
    weightLoss: Boolean(row.weight_loss),
    schoolLunchWeekdays: Boolean(row.school_lunch_weekdays),
    chaiCups: num(row.chai_cups, 0.5),
    rotisPerMeal: num(row.rotis_per_meal, 2),
    curryScale: num(row.curry_scale, 1),
    breakfastScale: num(row.breakfast_scale, 1),
    riceScale: num(row.rice_scale, 0.75),
    fruitScale: num(row.fruit_scale, 1),
    sortOrder: num(row.sort_order),
    updatedAt: iso(row.updated_at),
    deletedAt: nullableIso(row.deleted_at),
  }
}

function memberToRow(member: Member, userId: string): Record<string, unknown> {
  return {
    id: member.id,
    user_id: userId,
    name: member.name,
    role: member.role,
    age_years: member.ageYears,
    calorie_target: member.calorieTarget,
    protein_target: member.proteinTarget,
    sugar_limit: member.sugarLimit,
    water_goal: member.waterGoal,
    weight_loss: member.weightLoss,
    school_lunch_weekdays: member.schoolLunchWeekdays,
    chai_cups: member.chaiCups,
    rotis_per_meal: member.rotisPerMeal,
    curry_scale: member.curryScale,
    breakfast_scale: member.breakfastScale,
    rice_scale: member.riceScale,
    fruit_scale: member.fruitScale,
    sort_order: member.sortOrder,
    updated_at: member.updatedAt,
    deleted_at: member.deletedAt,
  }
}

function recipeFromRow(row: Record<string, unknown>): Recipe {
  const slots = Array.isArray(row.meal_slots) ? row.meal_slots.filter((slot) => slot === 'breakfast' || slot === 'lunch' || slot === 'dinner') : []
  const badge = row.badge === 'healthy' || row.badge === 'ok' || row.badge === 'limit' ? row.badge : 'ok'
  return {
    id: str(row.id),
    name: str(row.name, 'Dish'),
    builtIn: false,
    mealSlots: slots,
    protein: (typeof row.protein === 'string' ? row.protein : 'veg') as Recipe['protein'],
    carb: (typeof row.carb === 'string' ? row.carb : 'roti') as Recipe['carb'],
    cookMinutes: num(row.cook_minutes, 20),
    summary: str(row.summary),
    ingredients: Array.isArray(row.ingredients) ? (row.ingredients as Recipe['ingredients']) : [],
    steps: Array.isArray(row.steps) ? row.steps.map((step) => String(step)) : [],
    nutrition: {
      kcal: num((row.nutrition as { kcal?: unknown } | null)?.kcal),
      protein: num((row.nutrition as { protein?: unknown } | null)?.protein),
      carbs: num((row.nutrition as { carbs?: unknown } | null)?.carbs),
      fat: num((row.nutrition as { fat?: unknown } | null)?.fat),
      sugar: num((row.nutrition as { sugar?: unknown } | null)?.sugar),
      fiber: num((row.nutrition as { fiber?: unknown } | null)?.fiber),
    },
    badge,
    badgeReason: str(row.badge_reason, 'Added by the family.'),
    tip: typeof row.tip === 'string' ? row.tip : undefined,
    hasVegetables: Boolean(row.has_vegetables),
    includeInPlan: Boolean(row.include_in_plan),
    updatedAt: iso(row.updated_at),
    deletedAt: nullableIso(row.deleted_at),
  }
}

function recipeToRow(recipe: Recipe, userId: string): Record<string, unknown> {
  return {
    id: recipe.id,
    user_id: userId,
    name: recipe.name,
    meal_slots: recipe.mealSlots,
    protein: recipe.protein,
    carb: recipe.carb,
    cook_minutes: recipe.cookMinutes,
    summary: recipe.summary,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    nutrition: recipe.nutrition,
    badge: recipe.badge,
    badge_reason: recipe.badgeReason,
    tip: recipe.tip ?? null,
    has_vegetables: recipe.hasVegetables,
    include_in_plan: recipe.includeInPlan,
    updated_at: recipe.updatedAt,
    deleted_at: recipe.deletedAt,
  }
}

async function pullTable(
  supabase: SupabaseClient,
  table: string,
  userId: string,
): Promise<Record<string, unknown>[]> {
  const { data, error } = await supabase.from(table).select('*').eq('user_id', userId)
  if (error) throw new Error(error.message)
  return (data ?? []) as Record<string, unknown>[]
}

async function pushRows(
  supabase: SupabaseClient,
  table: string,
  rows: Record<string, unknown>[],
  onConflict: string,
): Promise<void> {
  for (let index = 0; index < rows.length; index += 100) {
    const chunk = rows.slice(index, index + 100)
    if (chunk.length === 0) continue
    const { error } = await supabase.from(table).upsert(chunk, { onConflict })
    if (error) throw new Error(error.message)
  }
}

export async function syncNow(): Promise<{ changed: boolean }> {
  const supabase = getSupabase()
  if (!supabase) return { changed: false }
  const { data } = await supabase.auth.getSession()
  const userId = data.session?.user.id
  if (!userId) return { changed: false }

  return enqueue(async () => {
    const local = await readSnapshot()
    let changed = false

    const syncList = async <T extends { id: string; updatedAt: string }>(
      table: string,
      locals: T[],
      fromRow: (row: Record<string, unknown>) => T,
      toRow: (item: T) => Record<string, unknown>,
      save: (item: T) => Promise<void>,
    ) => {
      const remoteRows = await pullTable(supabase, table, userId)
      const remote = new Map(remoteRows.map((row) => [str(row.id), row]))
      const toPush: Record<string, unknown>[] = []
      for (const row of remoteRows) {
        const item = fromRow(row)
        const existing = locals.find((localItem) => localItem.id === item.id)
        if (isNewer(item.updatedAt, existing?.updatedAt)) {
          await save(item)
          changed = true
        }
      }
      for (const item of locals) {
        const row = remote.get(item.id)
        if (!row || isNewer(item.updatedAt, iso(row.updated_at))) toPush.push(toRow(item))
      }
      await pushRows(supabase, table, toPush, 'user_id,id')
    }

    await syncList('family_members', local.members, memberFromRow, (item) => memberToRow(item, userId), putMember)
    await syncList(
      'custom_recipes',
      local.customRecipes,
      recipeFromRow,
      (item) => recipeToRow(item, userId),
      putRecipe,
    )
    await syncList(
      'week_plans',
      local.weeks,
      (row) =>
        ({
          id: str(row.id),
          seed: num(row.seed, 1),
          days: Array.isArray(row.days) ? (row.days as WeekPlan['days']) : [],
          updatedAt: iso(row.updated_at),
        }) satisfies WeekPlan,
      (item) => ({
        id: item.id,
        user_id: userId,
        seed: item.seed,
        days: item.days,
        updated_at: item.updatedAt,
      }),
      putWeek,
    )
    await syncList(
      'meal_logs',
      local.logs,
      (row) =>
        ({
          id: str(row.id),
          date: str(row.log_date),
          memberId: str(row.member_id),
          slot: str(row.slot) as MealLog['slot'],
          status: (row.status === 'planned' || row.status === 'other' || row.status === 'skipped' ? row.status : 'planned'),
          recipeId: typeof row.recipe_id === 'string' ? row.recipe_id : undefined,
          customName: typeof row.custom_name === 'string' ? row.custom_name : undefined,
          nutrition: row.nutrition && typeof row.nutrition === 'object' ? (row.nutrition as MealLog['nutrition']) : undefined,
          updatedAt: iso(row.updated_at),
          deletedAt: nullableIso(row.deleted_at),
        }) satisfies MealLog,
      (item) => ({
        id: item.id,
        user_id: userId,
        log_date: item.date,
        member_id: item.memberId,
        slot: item.slot,
        status: item.status,
        recipe_id: item.recipeId ?? null,
        custom_name: item.customName ?? null,
        nutrition: item.nutrition ?? null,
        updated_at: item.updatedAt,
        deleted_at: item.deletedAt,
      }),
      putLog,
    )
    await syncList(
      'water_logs',
      local.water,
      (row) =>
        ({
          id: str(row.id),
          date: str(row.log_date),
          memberId: str(row.member_id),
          glasses: num(row.glasses),
          updatedAt: iso(row.updated_at),
        }) satisfies WaterLog,
      (item) => ({
        id: item.id,
        user_id: userId,
        log_date: item.date,
        member_id: item.memberId,
        glasses: item.glasses,
        updated_at: item.updatedAt,
      }),
      putWater,
    )
    await syncList(
      'medicines',
      local.medicines,
      (row) =>
        ({
          id: str(row.id),
          memberId: str(row.member_id),
          name: str(row.name),
          dose: str(row.dose),
          time: str(row.at_time, '08:00'),
          updatedAt: iso(row.updated_at),
          deletedAt: nullableIso(row.deleted_at),
        }) satisfies Medicine,
      (item) => ({
        id: item.id,
        user_id: userId,
        member_id: item.memberId,
        name: item.name,
        dose: item.dose,
        at_time: item.time,
        updated_at: item.updatedAt,
        deleted_at: item.deletedAt,
      }),
      putMedicine,
    )
    await syncList(
      'medicine_logs',
      local.medicineLogs,
      (row) =>
        ({
          id: str(row.id),
          date: str(row.log_date),
          medicineId: str(row.medicine_id),
          taken: Boolean(row.taken),
          updatedAt: iso(row.updated_at),
        }) satisfies MedicineLog,
      (item) => ({
        id: item.id,
        user_id: userId,
        log_date: item.date,
        medicine_id: item.medicineId,
        taken: item.taken,
        updated_at: item.updatedAt,
      }),
      putMedicineLog,
    )

    const prefRows = await pullTable(supabase, 'preferences', userId)
    const remotePref = prefRows[0]
    if (remotePref && isNewer(iso(remotePref.updated_at), local.preferences.updatedAt)) {
      const sugar = remotePref.chai_sugar
      const next: Preferences = {
        chaiSugar: sugar === 'none' || sugar === 'full' || sugar === 'half' ? sugar : 'half',
        shopChecks:
          remotePref.shop_checks && typeof remotePref.shop_checks === 'object'
            ? (remotePref.shop_checks as Record<string, boolean>)
            : {},
        updatedAt: iso(remotePref.updated_at),
      }
      await putPreferences(next)
      changed = true
    } else if (!remotePref || isNewer(local.preferences.updatedAt, remotePref ? iso(remotePref.updated_at) : undefined)) {
      await pushRows(
        supabase,
        'preferences',
        [
          {
            user_id: userId,
            chai_sugar: local.preferences.chaiSugar,
            shop_checks: local.preferences.shopChecks,
            updated_at: local.preferences.updatedAt,
          },
        ],
        'user_id',
      )
    }

    return { changed }
  })
}
