import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ROLE_DEFAULTS, defaultMembers } from '../data/family'
import { RECIPES } from '../data/recipes'
import { berlinToday, weekStartFrom } from './dates'
import {
  defaultPreferences,
  enqueue,
  putInstallDismissed,
  putLog,
  putMedicine,
  putMedicineLog,
  putMember,
  putPreferences,
  putRecipe,
  putWater,
  putWeek,
  readSnapshot,
  replaceSnapshot,
  type Snapshot,
} from './db'
import { generateWeek, swapBlockReason } from './planner'
import { getSupabase, syncNow as runSync } from './sync'
import type {
  ChaiSugar,
  LogSlot,
  LogStatus,
  MealLog,
  MealSlot,
  Medicine,
  MedicineLog,
  Member,
  MemberRole,
  Nutrition,
  Recipe,
  WaterLog,
  WeekPlan,
} from './types'
import { nowIso, uid } from './format'
import { logKey } from './habits'

export interface SyncState {
  configured: boolean
  email: string | null
  syncing: boolean
  lastSync: string | null
  error: string | null
  notice: string | null
}

interface StoreValue extends Snapshot {
  ready: boolean
  online: boolean
  weekStart: string
  undoWeek: WeekPlan | null
  sync: SyncState
  recipes: Recipe[]
  setWeekStart: (start: string) => void
  ensureWeek: (start: string) => void
  swapMeal: (date: string, slot: MealSlot, recipeId: string) => string | null
  toggleLock: (date: string, slot: MealSlot) => void
  regenerate: () => void
  undoRegenerate: () => void
  logMeal: (input: {
    date: string
    memberId: string
    slot: LogSlot
    status: LogStatus
    recipeId?: string
    customName?: string
    nutrition?: Nutrition
  }) => void
  clearLog: (date: string, memberId: string, slot: LogSlot) => void
  setWater: (memberId: string, date: string, glasses: number) => void
  saveMedicine: (input: { id?: string; memberId: string; name: string; dose: string; time: string }) => void
  removeMedicine: (id: string) => void
  toggleMedicine: (id: string, date: string, taken: boolean) => void
  saveRecipe: (recipe: Recipe) => void
  removeRecipe: (id: string) => void
  updateMember: (member: Member) => void
  addMember: (role: MemberRole) => void
  removeMember: (id: string) => void
  resetMember: (id: string) => void
  setChaiSugar: (sugar: ChaiSugar) => void
  toggleShop: (weekId: string, key: string) => void
  dismissInstall: () => void
  signIn: (email: string) => Promise<void>
  signOut: () => Promise<void>
  syncNow: () => Promise<void>
  exportData: () => string
  importData: (raw: string) => string | null
}

const StoreContext = createContext<StoreValue | null>(null)

function mergeRecipes(custom: Recipe[]): Recipe[] {
  const ids = new Set(custom.map((recipe) => recipe.id))
  return [...RECIPES.filter((recipe) => !ids.has(recipe.id)), ...custom]
}

function withWeek(weeks: WeekPlan[], week: WeekPlan): WeekPlan[] {
  const exists = weeks.some((item) => item.id === week.id)
  return exists ? weeks.map((item) => (item.id === week.id ? week : item)) : [...weeks, week]
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  const [snapshot, setSnapshot] = useState<Snapshot>({
    members: [],
    customRecipes: [],
    weeks: [],
    logs: [],
    water: [],
    medicines: [],
    medicineLogs: [],
    preferences: defaultPreferences(),
    installDismissed: false,
  })
  const [weekStart, setWeekStartState] = useState(weekStartFrom(berlinToday()))
  const [undoWeek, setUndoWeek] = useState<WeekPlan | null>(null)
  const [sync, setSync] = useState<SyncState>({
    configured: Boolean(getSupabase()),
    email: null,
    syncing: false,
    lastSync: null,
    error: null,
    notice: null,
  })
  const snap = useRef(snapshot)
  snap.current = snapshot
  const syncRef = useRef<() => Promise<void>>(async () => undefined)
  const timer = useRef<number | null>(null)

  function replace(next: Snapshot) {
    snap.current = next
    setSnapshot(next)
  }

  function patch(partial: Partial<Snapshot>) {
    replace({ ...snap.current, ...partial })
  }

  function scheduleSync() {
    if (!getSupabase()) return
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      void syncRef.current()
    }, 1200)
  }

  async function syncAndRefresh() {
    if (!getSupabase()) return
    setSync((current) => ({ ...current, syncing: true, error: null }))
    try {
      const result = await runSync()
      if (result.changed) {
        const data = await enqueue(() => readSnapshot())
        replace(data)
      }
      setSync((current) => ({
        ...current,
        syncing: false,
        lastSync: new Date().toISOString(),
        error: null,
      }))
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sync failed'
      setSync((current) => ({ ...current, syncing: false, error: message }))
    }
  }
  syncRef.current = syncAndRefresh

  useEffect(() => {
    let active = true
    void enqueue(async () => {
      let data = await readSnapshot()
      const now = nowIso()
      if (data.members.length === 0) {
        const seeded = defaultMembers(now)
        for (const member of seeded) await putMember(member)
        data = { ...data, members: seeded }
      }
      const start = weekStartFrom(berlinToday())
      if (!data.weeks.some((week) => week.id === start)) {
        const week = generateWeek({
          weekStart: start,
          recipes: mergeRecipes(data.customRecipes),
          seed: 1,
          now,
        })
        await putWeek(week)
        data = { ...data, weeks: [...data.weeks, week] }
      }
      if (!active) return
      replace(data)
      setWeekStartState(start)
      setReady(true)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSync((current) => ({ ...current, email: session?.user.email ?? null }))
      if (session) void syncRef.current()
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const on = () => {
      setOnline(true)
      void syncRef.current()
    }
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  const recipes = useMemo(() => mergeRecipes(snapshot.customRecipes), [snapshot.customRecipes])

  function ensure(start: string): WeekPlan {
    const existing = snap.current.weeks.find((week) => week.id === start)
    if (existing) return existing
    const week = generateWeek({
      weekStart: start,
      recipes,
      seed: 1,
      now: nowIso(),
    })
    patch({ weeks: withWeek(snap.current.weeks, week) })
    void enqueue(() => putWeek(week))
    return week
  }

  function writeWeek(week: WeekPlan) {
    patch({ weeks: withWeek(snap.current.weeks, week) })
    void enqueue(() => putWeek(week))
    scheduleSync()
  }

  const value: StoreValue = {
    ...snapshot,
    ready,
    online,
    weekStart,
    undoWeek,
    sync,
    recipes,
    setWeekStart: (start) => {
      ensure(start)
      setWeekStartState(start)
      setUndoWeek(null)
    },
    ensureWeek: (start) => {
      ensure(start)
    },
    swapMeal: (date, slot, recipeId) => {
      const week = snap.current.weeks.find((item) => item.days.some((day) => day.date === date))
      if (!week) return 'No plan for that day.'
      const reason = swapBlockReason(week, recipes, date, slot, recipeId)
      if (reason) return reason
      const next: WeekPlan = {
        ...week,
        updatedAt: nowIso(),
        days: week.days.map((day) =>
          day.date === date ? { ...day, [slot]: { recipeId, locked: day[slot].locked } } : day,
        ),
      }
      writeWeek(next)
      return null
    },
    toggleLock: (date, slot) => {
      const week = snap.current.weeks.find((item) => item.days.some((day) => day.date === date))
      if (!week) return
      writeWeek({
        ...week,
        updatedAt: nowIso(),
        days: week.days.map((day) =>
          day.date === date ? { ...day, [slot]: { ...day[slot], locked: !day[slot].locked } } : day,
        ),
      })
    },
    regenerate: () => {
      const current = ensure(weekStart)
      const next = generateWeek({
        weekStart,
        recipes,
        seed: current.seed + 1,
        previous: current,
        now: nowIso(),
      })
      setUndoWeek(current)
      writeWeek(next)
    },
    undoRegenerate: () => {
      if (!undoWeek) return
      writeWeek(undoWeek)
      setUndoWeek(null)
    },
    logMeal: (input) => {
      const log: MealLog = {
        id: logKey(input.date, input.memberId, input.slot),
        date: input.date,
        memberId: input.memberId,
        slot: input.slot,
        status: input.status,
        recipeId: input.recipeId,
        customName: input.customName,
        nutrition: input.nutrition,
        updatedAt: nowIso(),
        deletedAt: null,
      }
      patch({ logs: withId(snap.current.logs, log) })
      void enqueue(() => putLog(log))
      scheduleSync()
    },
    clearLog: (date, memberId, slot) => {
      const id = logKey(date, memberId, slot)
      const existing = snap.current.logs.find((log) => log.id === id)
      if (!existing) return
      const log = { ...existing, deletedAt: nowIso(), updatedAt: nowIso() }
      patch({ logs: withId(snap.current.logs, log) })
      void enqueue(() => putLog(log))
      scheduleSync()
    },
    setWater: (memberId, date, glasses) => {
      const log: WaterLog = {
        id: `${date}|${memberId}`,
        date,
        memberId,
        glasses: Math.max(0, Math.min(20, glasses)),
        updatedAt: nowIso(),
      }
      patch({ water: withId(snap.current.water, log) })
      void enqueue(() => putWater(log))
      scheduleSync()
    },
    saveMedicine: (input) => {
      const medicine: Medicine = {
        id: input.id ?? uid(),
        memberId: input.memberId,
        name: input.name.trim(),
        dose: input.dose.trim(),
        time: input.time,
        updatedAt: nowIso(),
        deletedAt: null,
      }
      if (!medicine.name) return
      patch({ medicines: withId(snap.current.medicines, medicine) })
      void enqueue(() => putMedicine(medicine))
      scheduleSync()
    },
    removeMedicine: (id) => {
      const existing = snap.current.medicines.find((medicine) => medicine.id === id)
      if (!existing) return
      const medicine = { ...existing, deletedAt: nowIso(), updatedAt: nowIso() }
      patch({ medicines: withId(snap.current.medicines, medicine) })
      void enqueue(() => putMedicine(medicine))
      scheduleSync()
    },
    toggleMedicine: (id, date, taken) => {
      const log: MedicineLog = {
        id: `${date}|${id}`,
        date,
        medicineId: id,
        taken,
        updatedAt: nowIso(),
      }
      patch({ medicineLogs: withId(snap.current.medicineLogs, log) })
      void enqueue(() => putMedicineLog(log))
      scheduleSync()
    },
    saveRecipe: (recipe) => {
      const next = { ...recipe, builtIn: false, updatedAt: nowIso(), deletedAt: null }
      patch({ customRecipes: withId(snap.current.customRecipes, next) })
      void enqueue(() => putRecipe(next))
      scheduleSync()
    },
    removeRecipe: (id) => {
      const existing = snap.current.customRecipes.find((recipe) => recipe.id === id)
      if (!existing) return
      const next = { ...existing, deletedAt: nowIso(), updatedAt: nowIso() }
      patch({ customRecipes: withId(snap.current.customRecipes, next) })
      void enqueue(() => putRecipe(next))
      scheduleSync()
    },
    updateMember: (member) => {
      const next = { ...member, updatedAt: nowIso() }
      patch({ members: withId(snap.current.members, next) })
      void enqueue(() => putMember(next))
      scheduleSync()
    },
    addMember: (role) => {
      const defaults = ROLE_DEFAULTS[role]
      const member: Member = {
        id: uid(),
        name: 'New person',
        role,
        ageYears: null,
        sortOrder: snap.current.members.length,
        updatedAt: nowIso(),
        deletedAt: null,
        ...defaults,
      }
      patch({ members: [...snap.current.members, member] })
      void enqueue(() => putMember(member))
      scheduleSync()
    },
    removeMember: (id) => {
      const existing = snap.current.members.find((member) => member.id === id)
      const active = snap.current.members.filter((member) => member.deletedAt == null)
      if (!existing || active.length <= 1) return
      const next = { ...existing, deletedAt: nowIso(), updatedAt: nowIso() }
      patch({ members: withId(snap.current.members, next) })
      void enqueue(() => putMember(next))
      scheduleSync()
    },
    resetMember: (id) => {
      const existing = snap.current.members.find((member) => member.id === id)
      if (!existing) return
      const defaults = ROLE_DEFAULTS[existing.role]
      const next = { ...existing, ...defaults, updatedAt: nowIso() }
      patch({ members: withId(snap.current.members, next) })
      void enqueue(() => putMember(next))
      scheduleSync()
    },
    setChaiSugar: (sugar) => {
      const preferences = { ...snap.current.preferences, chaiSugar: sugar, updatedAt: nowIso() }
      patch({ preferences })
      void enqueue(() => putPreferences(preferences))
      scheduleSync()
    },
    toggleShop: (weekId, key) => {
      const id = `${weekId}:${key}`
      const shopChecks = { ...snap.current.preferences.shopChecks, [id]: !snap.current.preferences.shopChecks[id] }
      const preferences = { ...snap.current.preferences, shopChecks, updatedAt: nowIso() }
      patch({ preferences })
      void enqueue(() => putPreferences(preferences))
      scheduleSync()
    },
    dismissInstall: () => {
      patch({ installDismissed: true })
      void enqueue(() => putInstallDismissed(true))
    },
    signIn: async (email) => {
      const supabase = getSupabase()
      if (!supabase) throw new Error('Supabase is not configured')
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      })
      if (error) throw new Error(error.message)
      setSync((current) => ({ ...current, notice: 'Check that inbox for the sign-in link.' }))
    },
    signOut: async () => {
      const supabase = getSupabase()
      if (supabase) await supabase.auth.signOut()
      setSync((current) => ({ ...current, email: null, notice: null }))
    },
    syncNow: () => syncAndRefresh(),
    exportData: () => JSON.stringify({ version: 1, ...snap.current }, null, 2),
    importData: (raw) => {
      let parsed: unknown
      try {
        parsed = JSON.parse(raw)
      } catch {
        return 'That file is not valid JSON.'
      }
      if (!parsed || typeof parsed !== 'object') return 'That backup is empty.'
      const data = parsed as Partial<Snapshot>
      if (!Array.isArray(data.members) || data.members.length === 0) return 'The backup has no family.'
      const next: Snapshot = {
        members: data.members,
        customRecipes: Array.isArray(data.customRecipes) ? data.customRecipes : [],
        weeks: Array.isArray(data.weeks) ? data.weeks : [],
        logs: Array.isArray(data.logs) ? data.logs : [],
        water: Array.isArray(data.water) ? data.water : [],
        medicines: Array.isArray(data.medicines) ? data.medicines : [],
        medicineLogs: Array.isArray(data.medicineLogs) ? data.medicineLogs : [],
        preferences: data.preferences ?? defaultPreferences(),
        installDismissed: Boolean(data.installDismissed),
      }
      replace(next)
      const start = next.weeks.some((week) => week.id === weekStart) ? weekStart : (next.weeks[0]?.id ?? weekStart)
      setWeekStartState(start)
      void enqueue(() => replaceSnapshot(next))
      scheduleSync()
      return null
    },
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

function withId<T extends { id: string }>(list: T[], item: T): T[] {
  const index = list.findIndex((entry) => entry.id === item.id)
  if (index === -1) return [...list, item]
  const copy = list.slice()
  copy[index] = item
  return copy
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext)
  if (!value) throw new Error('useStore must be used inside StoreProvider')
  return value
}
