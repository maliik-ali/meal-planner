import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Badge, ScreenHeader, Sheet } from '../components/ui'
import { addDays, berlinToday, formatPretty, formatShort, weekdayShort, weekStartFrom } from '../lib/dates'
import { cx } from '../lib/format'
import { findRice, swapBlockReason } from '../lib/planner'
import { useStore } from '../lib/store'
import { buildShoppingList, groupShopping, shopDetail } from '../lib/shopping'
import type { MealSlot } from '../lib/types'

export function WeekScreen() {
  const store = useStore()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'shop' ? 'shop' : 'plan'
  const week = store.weeks.find((item) => item.id === store.weekStart)
  const [swap, setSwap] = useState<{ date: string; slot: MealSlot } | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const rice = week ? findRice(week, store.recipes) : null

  return (
    <div>
      <ScreenHeader eyebrow="Weekly timetable" title="This week">
        <p className="mt-2 text-sm text-white/80">
          {week ? `${formatShort(week.days[0]?.date ?? week.id)} – ${formatShort(week.days[6]?.date ?? week.id)}` : ''}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <button type="button" className="min-h-11 rounded-full bg-white/15 font-bold" onClick={() => store.setWeekStart(addDays(store.weekStart, -7))}>
            Previous
          </button>
          <button
            type="button"
            className="min-h-11 rounded-full bg-white/15 font-bold"
            onClick={() => store.setWeekStart(weekStartFrom(berlinToday()))}
          >
            Now
          </button>
          <button type="button" className="min-h-11 rounded-full bg-white/15 font-bold" onClick={() => store.setWeekStart(addDays(store.weekStart, 7))}>
            Next
          </button>
        </div>
      </ScreenHeader>

      <div className="mx-4 mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={tab === 'plan'}
          onClick={() => setParams({})}
          className={cx('min-h-11 rounded-2xl font-extrabold', tab === 'plan' ? 'bg-leaf text-white' : 'bg-card')}
        >
          Plan
        </button>
        <button
          type="button"
          aria-pressed={tab === 'shop'}
          onClick={() => setParams({ tab: 'shop' })}
          className={cx('min-h-11 rounded-2xl font-extrabold', tab === 'shop' ? 'bg-leaf text-white' : 'bg-card')}
        >
          Shopping
        </button>
      </div>

      {tab === 'shop' && week ? <Shopping weekId={week.id} /> : null}
      {tab === 'plan' && week ? (
        <div className="mt-4 space-y-3 px-4">
          <p className="rounded-2xl bg-saffron-soft px-3 py-2 text-sm">
            {rice
              ? `Rice once this week: ${weekdayShort(rice.date)} ${rice.slot} · ${rice.name}.`
              : 'No rice in this plan.'}{' '}
            Roti is the carb on the other days. Vegetables are in every lunch and dinner.
          </p>
          {week.days.map((day) => (
            <section key={day.date} className={cx('rounded-[1.5rem] bg-card p-3', day.date === berlinToday() ? 'ring-2 ring-leaf' : '')}>
              <h2 className="px-1 font-serif text-xl">{formatPretty(day.date)}</h2>
              {(['breakfast', 'lunch', 'dinner'] as const).map((slot) => {
                const recipe = store.recipes.find((item) => item.id === day[slot].recipeId)
                return (
                  <div key={slot} className="mt-2 flex items-center gap-2">
                    <Link to={recipe ? `/recipes/${recipe.id}` : '/recipes'} className="min-w-0 flex-1 rounded-2xl px-2 py-2">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wide text-muted">
                        {slot === 'breakfast' ? '7:00' : slot === 'lunch' ? 'Lunch' : '5:00'}
                      </span>
                      <span className="block font-extrabold leading-tight">{recipe?.name ?? 'Choose a dish'}</span>
                    </Link>
                    {recipe ? <Badge badge={recipe.badge} /> : null}
                    <button
                      type="button"
                      aria-pressed={day[slot].locked}
                      aria-label={day[slot].locked ? 'Unlock meal' : 'Lock meal'}
                      onClick={() => store.toggleLock(day.date, slot)}
                      className={cx('grid h-11 w-11 place-items-center rounded-full', day[slot].locked ? 'bg-leaf text-white' : 'bg-cream')}
                    >
                      {day[slot].locked ? '●' : '○'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMessage(null)
                        setSwap({ date: day.date, slot })
                      }}
                      className="min-h-11 rounded-full px-3 font-extrabold text-leaf"
                    >
                      Swap
                    </button>
                  </div>
                )
              })}
            </section>
          ))}
          <button type="button" onClick={() => store.regenerate()} className="min-h-12 w-full rounded-2xl bg-ink font-extrabold text-white">
            Regenerate unlocked meals
          </button>
          {store.undoWeek ? (
            <button type="button" onClick={() => store.undoRegenerate()} className="min-h-11 w-full font-extrabold text-leaf">
              Undo that plan
            </button>
          ) : null}
          <p className="text-center text-xs text-muted">A filled dot means the meal stays when you regenerate.</p>
        </div>
      ) : null}

      <Sheet
        open={swap != null}
        title="Swap meal"
        onClose={() => setSwap(null)}
      >
        {message ? <p className="mb-3 rounded-2xl bg-limit-soft px-3 py-2 text-sm text-limit">{message}</p> : null}
        <ul className="space-y-2">
          {store.recipes
            .filter((recipe) => recipe.deletedAt == null && swap && recipe.mealSlots.includes(swap.slot))
            .map((recipe) => (
              <li key={recipe.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 rounded-2xl bg-cream px-3 py-3 text-left"
                  onClick={() => {
                    if (!swap || !week) return
                    const reason = swapBlockReason(week, store.recipes, swap.date, swap.slot, recipe.id)
                    if (reason) {
                      setMessage(reason)
                      return
                    }
                    store.swapMeal(swap.date, swap.slot, recipe.id)
                    setSwap(null)
                  }}
                >
                  <span className="font-extrabold">{recipe.name}</span>
                  <Badge badge={recipe.badge} />
                </button>
              </li>
            ))}
        </ul>
      </Sheet>
    </div>
  )
}

function Shopping({ weekId }: { weekId: string }) {
  const store = useStore()
  const week = store.weeks.find((item) => item.id === weekId)
  if (!week) return null
  const groups = groupShopping(
    buildShoppingList({
      plan: week,
      members: store.members,
      recipes: store.recipes,
      sugar: store.preferences.chaiSugar,
    }),
  )
  return (
    <div className="mt-4 space-y-4 px-4">
      <p className="text-sm leading-relaxed text-muted">
        For the people eating at home. Weekday school lunches are not on this list. Atta, daal, and lauki are at the
        Turkish or Asian shop; the rest is REWE, Lidl, Aldi, or Edeka. Skip a spice you already have open.
      </p>
      {groups.map((group) => (
        <section key={group.aisle}>
          <h2 className="font-serif text-2xl">{group.label}</h2>
          <ul className="mt-2 overflow-hidden rounded-3xl bg-card">
            {group.items.map((item) => {
              const checked = Boolean(store.preferences.shopChecks[`${weekId}:${item.key}`])
              return (
                <li key={item.key} className="border-b border-line last:border-b-0">
                  <label className="flex min-h-12 items-center gap-3 px-3 py-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => store.toggleShop(weekId, item.key)}
                    />
                    <span className={cx('flex-1', checked ? 'text-muted line-through' : '')}>
                      <span className="block font-bold">{item.label}</span>
                      <span className="text-sm text-muted">{shopDetail(item)}</span>
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
