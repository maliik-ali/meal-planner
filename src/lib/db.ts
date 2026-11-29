import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type {
  MealLog,
  Medicine,
  MedicineLog,
  Member,
  Preferences,
  Recipe,
  WaterLog,
  WeekPlan,
} from './types'

interface KyaDB extends DBSchema {
  members: { key: string; value: Member }
  customRecipes: { key: string; value: Recipe }
  weeks: { key: string; value: WeekPlan }
  mealLogs: { key: string; value: MealLog }
  water: { key: string; value: WaterLog }
  medicines: { key: string; value: Medicine }
  medicineLogs: { key: string; value: MedicineLog }
  meta: { key: string; value: Preferences | boolean }
}

export interface Snapshot {
  members: Member[]
  customRecipes: Recipe[]
  weeks: WeekPlan[]
  logs: MealLog[]
  water: WaterLog[]
  medicines: Medicine[]
  medicineLogs: MedicineLog[]
  preferences: Preferences
  installDismissed: boolean
}

const PREFS_KEY = 'preferences'
const INSTALL_KEY = 'installDismissed'

let databasePromise: Promise<IDBPDatabase<KyaDB>> | null = null
let queue: Promise<unknown> = Promise.resolve()

export function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task)
  queue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

function database(): Promise<IDBPDatabase<KyaDB>> {
  if (!databasePromise) {
    databasePromise = openDB<KyaDB>('kya-pakaein', 1, {
      upgrade(db) {
        db.createObjectStore('members', { keyPath: 'id' })
        db.createObjectStore('customRecipes', { keyPath: 'id' })
        db.createObjectStore('weeks', { keyPath: 'id' })
        db.createObjectStore('mealLogs', { keyPath: 'id' })
        db.createObjectStore('water', { keyPath: 'id' })
        db.createObjectStore('medicines', { keyPath: 'id' })
        db.createObjectStore('medicineLogs', { keyPath: 'id' })
        db.createObjectStore('meta')
      },
    })
  }
  return databasePromise
}

export const defaultPreferences = (): Preferences => ({
  chaiSugar: 'half',
  shopChecks: {},
  updatedAt: new Date().toISOString(),
})

export async function readSnapshot(): Promise<Snapshot> {
  const db = await database()
  const [members, customRecipes, weeks, logs, water, medicines, medicineLogs, preferences, installDismissed] =
    await Promise.all([
      db.getAll('members'),
      db.getAll('customRecipes'),
      db.getAll('weeks'),
      db.getAll('mealLogs'),
      db.getAll('water'),
      db.getAll('medicines'),
      db.getAll('medicineLogs'),
      db.get('meta', PREFS_KEY),
      db.get('meta', INSTALL_KEY),
    ])
  return {
    members,
    customRecipes,
    weeks,
    logs,
    water,
    medicines,
    medicineLogs,
    preferences: preferences && typeof preferences === 'object' ? (preferences as Preferences) : defaultPreferences(),
    installDismissed: installDismissed === true,
  }
}

export async function putMember(member: Member): Promise<void> {
  await (await database()).put('members', member)
}

export async function putRecipe(recipe: Recipe): Promise<void> {
  await (await database()).put('customRecipes', recipe)
}

export async function putWeek(week: WeekPlan): Promise<void> {
  await (await database()).put('weeks', week)
}

export async function putLog(log: MealLog): Promise<void> {
  await (await database()).put('mealLogs', log)
}

export async function putWater(log: WaterLog): Promise<void> {
  await (await database()).put('water', log)
}

export async function putMedicine(medicine: Medicine): Promise<void> {
  await (await database()).put('medicines', medicine)
}

export async function putMedicineLog(log: MedicineLog): Promise<void> {
  await (await database()).put('medicineLogs', log)
}

export async function putPreferences(preferences: Preferences): Promise<void> {
  await (await database()).put('meta', preferences, PREFS_KEY)
}

export async function putInstallDismissed(dismissed: boolean): Promise<void> {
  await (await database()).put('meta', dismissed, INSTALL_KEY)
}

export async function replaceSnapshot(snapshot: Snapshot): Promise<void> {
  const db = await database()
  const tx = db.transaction(
    ['members', 'customRecipes', 'weeks', 'mealLogs', 'water', 'medicines', 'medicineLogs', 'meta'],
    'readwrite',
  )
  await Promise.all([
    tx.objectStore('members').clear(),
    tx.objectStore('customRecipes').clear(),
    tx.objectStore('weeks').clear(),
    tx.objectStore('mealLogs').clear(),
    tx.objectStore('water').clear(),
    tx.objectStore('medicines').clear(),
    tx.objectStore('medicineLogs').clear(),
  ])
  await Promise.all([
    ...snapshot.members.map((item) => tx.objectStore('members').put(item)),
    ...snapshot.customRecipes.map((item) => tx.objectStore('customRecipes').put(item)),
    ...snapshot.weeks.map((item) => tx.objectStore('weeks').put(item)),
    ...snapshot.logs.map((item) => tx.objectStore('mealLogs').put(item)),
    ...snapshot.water.map((item) => tx.objectStore('water').put(item)),
    ...snapshot.medicines.map((item) => tx.objectStore('medicines').put(item)),
    ...snapshot.medicineLogs.map((item) => tx.objectStore('medicineLogs').put(item)),
    tx.objectStore('meta').put(snapshot.preferences, PREFS_KEY),
    tx.objectStore('meta').put(snapshot.installDismissed, INSTALL_KEY),
  ])
  await tx.done
}
