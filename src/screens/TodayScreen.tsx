import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Disclaimer, ScreenHeader, Sheet } from '../components/ui'
import { berlinHour, berlinToday, focusSlot, formatPretty, slotLabel, slotTime, weekStartFrom } from '../lib/dates'
import { cx } from '../lib/format'
import { logKey } from '../lib/habits'
import {
  chaiNutrition,
  eatsAtSchool,
  fmt,
  fruitNutrition,
  mealNutrition,
  plateLabel,
  schoolNutrition,
} from '../lib/nutrition'
import { activeMembers } from '../lib/score'
import { useStore } from '../lib/store'
import type { LogSlot, MealSlot, Member, Recipe } from '../lib/types'

export function TodayScreen() {
  const store = useStore()
  const today = berlinToday()
  useEffect(() => {
    store.ensureWeek(weekStartFrom(today))
  }, [store, today])
  const hour = berlinHour()
  const focus = focusSlot(hour)
  const start = store.weeks.find((week) => week.days.some((day) => day.date === today))
  const day = start?.days.find((item) => item.date === today)
  const members = activeMembers(store.members)
  const [swapSlot, setSwapSlot] = useState<MealSlot | null>(null)
  const [logSlot, setLogSlot] = useState<MealSlot | null>(null)
  const recipeFor = (id: string) => store.recipes.find((recipe) => recipe.id === id)

  if (!day) {
    return (
      <ScreenHeader eyebrow="Stuttgart" title="Kya Pakaein">
        <p className="mt-2 text-white/80">The week is still loading.</p>
      </ScreenHeader>
    )
  }

  const focusRecipe = recipeFor(day[focus].recipeId)
  const sugar = store.preferences.chaiSugar
  const sugarText = sugar === 'none' ? 'no sugar' : sugar === 'half' ? '½ teaspoon of sugar' : '1 teaspoon of sugar'
  const breakfast = recipeFor(day.breakfast.recipeId)

  return (
    <div>
      <ScreenHeader eyebrow={`${formatPretty(today)} · Stuttgart`} title="Kya Pakaein">
        <p className="mt-2 text-lg text-white/90">
          <span lang="ur" dir="rtl" className="font-urdu">
            آج کیا پکائیں؟
          </span>
        </p>
      </ScreenHeader>

      {focusRecipe ? (
        <div className="px-4 -mt-3">
          <Link
            to={`/recipes/${focusRecipe.id}`}
            className="block rounded-[1.6rem] bg-card p-4 shadow-[0_10px_30px_rgba(28,40,34,0.08)]"
          >
            <p className="text-xs font-extrabold uppercase tracking-wide text-saffron">
              Cook next · {slotLabel(focus)} · {slotTime(focus)}
            </p>
            <p className="mt-1 font-serif text-3xl leading-tight">{focusRecipe.name}</p>
            <p className="mt-2 text-sm text-muted">
              {focusRecipe.cookMinutes} min · {focusRecipe.summary}
            </p>
            <div className="mt-3">
              <Badge badge={focusRecipe.badge} />
            </div>
          </Link>
        </div>
      ) : null}

      <section className="mx-4 mt-4 rounded-3xl bg-saffron-soft px-4 py-3 text-sm leading-relaxed text-ink">
        Instead of paratha and sweet chai: <strong>{breakfast?.name ?? 'today’s breakfast'}</strong>, {sugarText} in
        the chai, and whole fruit after the gym — not juice or a shake.
        {sugar === 'full' ? ' One teaspoon is the old habit. Half is the lighter cup.' : ''}
      </section>

      <div className="mt-4 space-y-4 px-4">
        {(['breakfast', 'lunch', 'dinner'] as const).map((slot) => {
          const recipe = recipeFor(day[slot].recipeId)
          if (!recipe) return null
          return (
            <MealCard
              key={slot}
              date={today}
              slot={slot}
              recipe={recipe}
              members={members}
              focused={slot === focus}
              logs={store.logs}
              onSwap={() => setSwapSlot(slot)}
              onLog={() => setLogSlot(slot)}
              onAte={() => markEveryone(store, today, slot, members)}
            />
          )
        })}
      </div>

      <Extras today={today} members={members} />
      <WaterStrip today={today} members={members} />
      <MedicineStrip today={today} />

      {store.installDismissed ? null : <InstallHint />}

      <div className="px-4 py-6">
        <Disclaimer />
      </div>

      <SwapSheet slot={swapSlot} date={today} onClose={() => setSwapSlot(null)} />
      <LogSheet slot={logSlot} date={today} members={members} onClose={() => setLogSlot(null)} />
    </div>
  )
}

function MealCard({
  date,
  slot,
  recipe,
  members,
  focused,
  logs,
  onSwap,
  onLog,
  onAte,
}: {
  date: string
  slot: MealSlot
  recipe: Recipe
  members: Member[]
  focused: boolean
  logs: ReturnType<typeof useStore>['logs']
  onSwap: () => void
  onLog: () => void
  onAte: () => void
}) {
  const eaters = members.filter((member) => !eatsAtSchool(member, date, slot))
  const logged = eaters.filter((member) => {
    const log = logs.find((item) => item.id === logKey(date, member.id, slot) && item.deletedAt == null)
    return log?.status === 'planned'
  }).length
  return (
    <article
      id={`meal-${slot}`}
      className={cx('rounded-[1.6rem] bg-card p-4 shadow-[0_8px_24px_rgba(28,40,34,0.05)]', focused ? 'ring-2 ring-saffron' : '')}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wide text-muted">
            {slotLabel(slot)} · {slotTime(slot)}
            {recipe.cookMinutes ? ` · ${recipe.cookMinutes} min` : ''}
          </p>
          <h2 className="mt-1 font-serif text-[1.7rem] leading-tight">
            <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
          </h2>
        </div>
        <Badge badge={recipe.badge} />
      </div>
      <p className="mt-2 text-sm leading-relaxed">{recipe.badgeReason}</p>
      {recipe.tip ? <p className="mt-2 text-sm text-muted">{recipe.tip}</p> : null}
      <p className="mt-3 text-xs font-bold uppercase tracking-wide text-muted">
        {recipe.carb === 'roti' && slot !== 'breakfast' ? 'Curry plus roti' : 'On the plate'}
      </p>
      <ul className="mt-1 divide-y divide-line">
        {members.map((member) => {
          const school = eatsAtSchool(member, date, slot)
          const plate = school ? schoolNutrition(member) : mealNutrition(member, recipe, slot)
          return (
            <li key={member.id} className="py-2">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-extrabold">{member.name}</p>
                <p className="text-right text-sm font-bold tabular-nums">
                  {fmt(plate.kcal)} kcal · {fmt(plate.protein)}g protein
                </p>
              </div>
              <p className="text-sm text-muted">
                {school ? 'School lunch' : plateLabel(member, recipe, slot)}
                {school ? ` · if they eat at home: ${plateLabel(member, recipe, slot)}` : ''}
              </p>
              <p className="text-xs tabular-nums text-muted">
                Carbs {fmt(plate.carbs)}g · fat {fmt(plate.fat)}g · sugar {fmt(plate.sugar)}g · fibre {fmt(plate.fiber)}g
              </p>
            </li>
          )
        })}
      </ul>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onAte}
          className={cx(
            'min-h-11 rounded-2xl px-3 font-extrabold',
            logged === eaters.length && eaters.length > 0 ? 'bg-leaf text-white' : 'bg-leaf-soft text-leaf',
          )}
        >
          {logged === eaters.length && eaters.length > 0 ? 'Eaten as planned' : 'We ate this'}
        </button>
        <button type="button" onClick={onLog} className="min-h-11 rounded-2xl bg-cream px-3 font-extrabold">
          Someone else
        </button>
      </div>
      <button type="button" onClick={onSwap} className="mt-2 min-h-11 w-full rounded-2xl font-bold text-leaf">
        Swap this meal
      </button>
    </article>
  )
}

function markEveryone(
  store: ReturnType<typeof useStore>,
  date: string,
  slot: MealSlot,
  members: Member[],
) {
  const eaters = members.filter((member) => !eatsAtSchool(member, date, slot))
  const allPlanned = eaters.every((member) => {
    const log = store.logs.find((item) => item.id === logKey(date, member.id, slot) && item.deletedAt == null)
    return log?.status === 'planned'
  })
  for (const member of eaters) {
    if (allPlanned) store.clearLog(date, member.id, slot)
    else store.logMeal({ date, memberId: member.id, slot, status: 'planned' })
  }
}

function Extras({ today, members }: { today: string; members: Member[] }) {
  const store = useStore()
  const sugar = store.preferences.chaiSugar
  return (
    <section className="mx-4 mt-4 rounded-[1.6rem] bg-card p-4">
      <h2 className="font-serif text-2xl">Chai and fruit</h2>
      <p className="mt-1 text-sm text-muted">Malik drinks a full cup. Everyone else drinks less. Tick what actually happened.</p>
      <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Sugar in chai">
        {(
          [
            ['none', 'None'],
            ['half', '½ tsp'],
            ['full', '1 tsp'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={sugar === value}
            onClick={() => store.setChaiSugar(value)}
            className={cx(
              'min-h-11 rounded-2xl font-extrabold',
              sugar === value ? 'bg-leaf text-white' : 'bg-cream',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <ExtraRow today={today} members={members} slot="chai" title="Chai drunk" />
      <ExtraRow today={today} members={members} slot="fruit" title="Fruit eaten" />
      {members.some((member) => member.weightLoss) ? (
        <div className="mt-4">
          <h3 className="font-extrabold">Milk after the gym</h3>
          <p className="text-sm text-muted">250 ml of 1.5% milk, about 118 kcal and 9g protein. Not a shake.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {members
              .filter((member) => member.weightLoss)
              .map((member) => {
                const log = store.logs.find((item) => item.id === logKey(today, member.id, 'milk') && item.deletedAt == null)
                const on = log?.status === 'planned'
                return (
                  <button
                    key={member.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      on
                        ? store.clearLog(today, member.id, 'milk')
                        : store.logMeal({ date: today, memberId: member.id, slot: 'milk', status: 'planned' })
                    }
                    className={cx('min-h-11 rounded-full px-4 font-bold', on ? 'bg-leaf text-white' : 'bg-cream')}
                  >
                    {member.name}
                    {on ? ' · logged' : ''}
                  </button>
                )
              })}
          </div>
        </div>
      ) : null}
      <ChaiNote members={members} />
    </section>
  )
}

function ExtraRow({
  today,
  members,
  slot,
  title,
}: {
  today: string
  members: Member[]
  slot: LogSlot
  title: string
}) {
  const store = useStore()
  const relevant = members.filter((member) => (slot === 'chai' ? member.chaiCups > 0 : member.fruitScale > 0))
  const allOn = relevant.every((member) => {
    const log = store.logs.find((item) => item.id === logKey(today, member.id, slot) && item.deletedAt == null)
    return log?.status === 'planned'
  })
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-extrabold">{title}</h3>
        <button
          type="button"
          onClick={() => {
            for (const member of relevant) {
              if (allOn) store.clearLog(today, member.id, slot)
              else store.logMeal({ date: today, memberId: member.id, slot, status: 'planned' })
            }
          }}
          className="min-h-11 rounded-full px-3 font-bold text-leaf"
        >
          {allOn ? 'Clear all' : 'Everyone'}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {relevant.map((member) => {
          const log = store.logs.find((item) => item.id === logKey(today, member.id, slot) && item.deletedAt == null)
          const on = log?.status === 'planned'
          return (
            <button
              key={member.id}
              type="button"
              aria-pressed={on}
              onClick={() =>
                on
                  ? store.clearLog(today, member.id, slot)
                  : store.logMeal({ date: today, memberId: member.id, slot, status: 'planned' })
              }
              className={cx('min-h-11 rounded-full px-3 font-bold', on ? 'bg-leaf text-white' : 'bg-cream')}
            >
              {member.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function ChaiNote({ members }: { members: Member[] }) {
  const malik = members.find((member) => member.role === 'man') ?? members[0]
  const adult = members.find((member) => member.role === 'woman') ?? malik
  if (!malik || !adult) return null
  return (
    <p className="mt-3 text-xs text-muted">
      Malik’s cup with ½ teaspoon is about {fmt(chaiNutrition(malik, 'half').kcal)} kcal. An adult piece of fruit is about{' '}
      {fmt(fruitNutrition(adult).kcal)} kcal.
    </p>
  )
}

function WaterStrip({ today, members }: { today: string; members: Member[] }) {
  const store = useStore()
  return (
    <section className="mx-4 mt-4">
      <h2 className="px-1 font-serif text-2xl">Water</h2>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {members.map((member) => {
          const log = store.water.find((item) => item.id === `${today}|${member.id}`)
          const glasses = log?.glasses ?? 0
          return (
            <button
              key={member.id}
              type="button"
              onClick={() => store.setWater(member.id, today, glasses + 1)}
              className="min-w-28 rounded-3xl bg-card px-3 py-3 text-left shadow-sm"
            >
              <span className="block text-sm font-extrabold">{member.name}</span>
              <span className="mt-1 block font-serif text-2xl tabular-nums">
                {glasses}
                <span className="text-base text-muted">/{member.waterGoal}</span>
              </span>
              <span className="text-xs font-bold text-leaf">+1 glass</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function MedicineStrip({ today }: { today: string }) {
  const store = useStore()
  const meds = store.medicines.filter((medicine) => medicine.deletedAt == null)
  if (meds.length === 0) return null
  const members = activeMembers(store.members)
  return (
    <section className="mx-4 mt-4 rounded-[1.6rem] bg-card p-4">
      <h2 className="font-serif text-2xl">Medicine and vitamins</h2>
      <ul className="mt-2 space-y-2">
        {meds.map((medicine) => {
          const member = members.find((item) => item.id === medicine.memberId)
          const log = store.medicineLogs.find((item) => item.id === `${today}|${medicine.id}`)
          return (
            <li key={medicine.id}>
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={Boolean(log?.taken)}
                  onChange={(event) => store.toggleMedicine(medicine.id, today, event.target.checked)}
                />
                <span>
                  <span className="block font-extrabold">
                    {member?.name ?? 'Family'} · {medicine.name}
                  </span>
                  <span className="text-sm text-muted">
                    {medicine.dose} · {medicine.time}
                  </span>
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function InstallHint() {
  const store = useStore()
  const ios = useMemo(() => /iphone|ipad|ipod/i.test(navigator.userAgent), [])
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
  if (standalone) return null
  return (
    <section className="mx-4 mt-4 rounded-3xl bg-leaf-soft p-4 text-sm">
      <p className="font-extrabold">Keep it on the home screen</p>
      <p className="mt-1 leading-relaxed">
        {ios
          ? 'In Safari, tap Share, then Add to Home Screen. After that it opens like an app and works offline.'
          : 'Install Kya Pakaein so it opens like an app and keeps working with no signal.'}
      </p>
      <button type="button" onClick={() => store.dismissInstall()} className="mt-2 min-h-11 font-bold text-leaf">
        Hide this
      </button>
    </section>
  )
}

function SwapSheet({ slot, date, onClose }: { slot: MealSlot | null; date: string; onClose: () => void }) {
  const store = useStore()
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const options = store.recipes.filter((recipe) => {
    if (recipe.deletedAt) return false
    if (!slot || !recipe.mealSlots.includes(slot)) return false
    const haystack = `${recipe.name} ${recipe.summary}`.toLowerCase()
    return haystack.includes(query.trim().toLowerCase())
  })
  return (
    <Sheet open={slot != null} title={slot ? `Swap ${slotLabel(slot).toLowerCase()}` : 'Swap'} onClose={onClose}>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search dishes"
        aria-label="Search dishes"
        className="mb-3 w-full rounded-2xl border border-line bg-cream px-4 py-3"
      />
      {message ? <p className="mb-3 rounded-2xl bg-limit-soft px-3 py-2 text-sm text-limit">{message}</p> : null}
      <ul className="space-y-2">
        {options.map((recipe) => (
          <li key={recipe.id}>
            <button
              type="button"
              onClick={() => {
                if (!slot) return
                const reason = store.swapMeal(date, slot, recipe.id)
                if (reason) {
                  setMessage(reason)
                  return
                }
                setMessage(null)
                onClose()
              }}
              className="flex w-full items-center justify-between gap-3 rounded-2xl bg-cream px-3 py-3 text-left"
            >
              <span>
                <span className="block font-extrabold">{recipe.name}</span>
                <span className="text-sm text-muted">
                  {recipe.cookMinutes} min · {recipe.protein}
                </span>
              </span>
              <Badge badge={recipe.badge} />
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}

function LogSheet({
  slot,
  date,
  members,
  onClose,
}: {
  slot: MealSlot | null
  date: string
  members: Member[]
  onClose: () => void
}) {
  const store = useStore()
  const [otherFor, setOtherFor] = useState<string | null>(null)
  const [customName, setCustomName] = useState('')
  const [kcal, setKcal] = useState('')
  const [protein, setProtein] = useState('')
  if (!slot) return null
  const eaters = members.filter((member) => !eatsAtSchool(member, date, slot))
  const schoolKids = members.filter((member) => eatsAtSchool(member, date, slot))
  return (
    <Sheet open title={`Log ${slotLabel(slot).toLowerCase()}`} onClose={onClose}>
      <ul className="space-y-4">
        {eaters.map((member) => {
          const log = store.logs.find((item) => item.id === logKey(date, member.id, slot) && item.deletedAt == null)
          return (
            <li key={member.id}>
              <p className="font-extrabold">{member.name}</p>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {(
                  [
                    ['planned', 'As planned'],
                    ['other', 'Other'],
                    ['skipped', 'Skipped'],
                  ] as const
                ).map(([status, label]) => (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={log?.status === status}
                    onClick={() => {
                      if (status === 'other') {
                        setOtherFor(member.id)
                        return
                      }
                      store.logMeal({ date, memberId: member.id, slot, status })
                    }}
                    className={cx(
                      'min-h-11 rounded-2xl text-sm font-extrabold',
                      log?.status === status ? 'bg-leaf text-white' : 'bg-cream',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {otherFor === member.id ? (
                <div className="mt-2 rounded-2xl bg-cream p-3">
                  <label className="block text-sm font-bold" htmlFor={`other-${member.id}`}>
                    What was it?
                  </label>
                  <input
                    id={`other-${member.id}`}
                    value={customName}
                    onChange={(event) => setCustomName(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-line px-3 py-2"
                  />
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <input
                      inputMode="numeric"
                      aria-label="Calories"
                      placeholder="kcal"
                      value={kcal}
                      onChange={(event) => setKcal(event.target.value)}
                      className="rounded-xl border border-line px-3 py-2"
                    />
                    <input
                      inputMode="numeric"
                      aria-label="Protein grams"
                      placeholder="protein g"
                      value={protein}
                      onChange={(event) => setProtein(event.target.value)}
                      className="rounded-xl border border-line px-3 py-2"
                    />
                  </div>
                  <button
                    type="button"
                    className="mt-2 min-h-11 font-extrabold text-leaf"
                    onClick={() => {
                      store.logMeal({
                        date,
                        memberId: member.id,
                        slot,
                        status: 'other',
                        customName: customName.trim() || 'Something else',
                        nutrition: {
                          kcal: Number(kcal) || 0,
                          protein: Number(protein) || 0,
                          carbs: 0,
                          fat: 0,
                          sugar: 0,
                          fiber: 0,
                        },
                      })
                      setOtherFor(null)
                    }}
                  >
                    Save this
                  </button>
                  <p className="mt-2 text-xs font-bold text-muted">Or pick a dish</p>
                  <div className="mt-1 max-h-40 space-y-1 overflow-y-auto">
                    {store.recipes
                      .filter((recipe) => recipe.deletedAt == null && recipe.mealSlots.includes(slot))
                      .map((recipe) => (
                        <button
                          key={recipe.id}
                          type="button"
                          className="block min-h-11 w-full rounded-xl px-2 text-left font-bold"
                          onClick={() => {
                            store.logMeal({
                              date,
                              memberId: member.id,
                              slot,
                              status: 'other',
                              recipeId: recipe.id,
                              customName: recipe.name,
                            })
                            setOtherFor(null)
                          }}
                        >
                          {recipe.name}
                        </button>
                      ))}
                  </div>
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
      {schoolKids.length > 0 ? (
        <div className="mt-4">
          <h3 className="font-extrabold">School lunch</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {schoolKids.map((member) => {
              const log = store.logs.find((item) => item.id === logKey(date, member.id, 'school') && item.deletedAt == null)
              const on = log?.status === 'planned'
              return (
                <button
                  key={member.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    on
                      ? store.clearLog(date, member.id, 'school')
                      : store.logMeal({ date, memberId: member.id, slot: 'school', status: 'planned' })
                  }
                  className={cx('min-h-11 rounded-full px-3 font-bold', on ? 'bg-leaf text-white' : 'bg-cream')}
                >
                  {member.name}
                  {on ? ' · ate' : ' · mark eaten'}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}
    </Sheet>
  )
}
