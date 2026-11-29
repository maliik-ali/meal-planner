import { useState, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useStore } from '../lib/store'
import type { Aisle, Badge, Carb, Ingredient, MealSlot, Protein, Recipe } from '../lib/types'
import { uid } from '../lib/format'

const PROTEINS: Protein[] = ['chicken', 'beef', 'mutton', 'fish', 'daal', 'chana', 'eggs', 'veg', 'dairy']
const CARBS: Carb[] = ['roti', 'rice', 'oats', 'besan', 'none']
const BADGES: Badge[] = ['healthy', 'ok', 'limit']
const AISLES: Aisle[] = ['protein', 'veg', 'fruit', 'dairy', 'pantry']
const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner']

export function RecipeFormScreen() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const store = useStore()
  const from = store.recipes.find((recipe) => recipe.id === (id ?? params.get('from')))
  const [draft, setDraft] = useState<Recipe>(() => blank(from))
  const [error, setError] = useState<string | null>(null)

  function update(partial: Partial<Recipe>) {
    setDraft((current) => ({ ...current, ...partial }))
  }

  function save() {
    if (!draft.name.trim()) {
      setError('Give the dish a name.')
      return
    }
    if (draft.ingredients.filter((item) => item.item.trim()).length === 0) {
      setError('Add at least one ingredient.')
      return
    }
    const ingredients = draft.ingredients.filter((item) => item.item.trim())
    const recipe: Recipe = {
      ...draft,
      id: id && from && !from.builtIn ? from.id : uid(),
      name: draft.name.trim(),
      builtIn: false,
      ingredients,
      steps: draft.steps.map((step) => step.trim()).filter(Boolean),
      hasVegetables: ingredients.some((item) => item.aisle === 'veg' || item.aisle === 'fruit'),
      includeInPlan: draft.includeInPlan && draft.cookMinutes <= 30 && draft.mealSlots.length > 0,
      badgeReason: draft.badgeReason.trim() || 'Added by the family.',
      deletedAt: null,
    }
    store.saveRecipe(recipe)
    navigate(`/recipes/${recipe.id}`)
  }

  return (
    <form
      className="px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-8"
      onSubmit={(event) => {
        event.preventDefault()
        save()
      }}
    >
      <button type="button" onClick={() => navigate(-1)} className="min-h-11 font-bold text-leaf">
        Back
      </button>
      <h1 className="font-serif text-4xl">{id ? 'Edit dish' : 'Add a dish'}</h1>
      <p className="mt-2 text-sm text-muted">
        Use this for something you already cook, including meals from the past month, so the plan can repeat them.
      </p>

      <Field label="Name">
        <input value={draft.name} onChange={(event) => update({ name: event.target.value })} className={inputClass} />
      </Field>
      <Field label="Short description">
        <textarea
          value={draft.summary}
          onChange={(event) => update({ summary: event.target.value })}
          rows={2}
          className={inputClass}
        />
      </Field>
      <fieldset>
        <legend className="mt-4 font-extrabold">Which meals?</legend>
        <div className="mt-2 flex gap-2">
          {SLOTS.map((slot) => {
            const on = draft.mealSlots.includes(slot)
            return (
              <button
                key={slot}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  update({
                    mealSlots: on ? draft.mealSlots.filter((item) => item !== slot) : [...draft.mealSlots, slot],
                  })
                }
                className={on ? 'min-h-11 flex-1 rounded-2xl bg-leaf font-bold text-white' : 'min-h-11 flex-1 rounded-2xl bg-card font-bold'}
              >
                {slot}
              </button>
            )
          })}
        </div>
      </fieldset>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Field label="Protein">
          <select value={draft.protein} onChange={(event) => update({ protein: event.target.value as Protein })} className={inputClass}>
            {PROTEINS.map((protein) => (
              <option key={protein}>{protein}</option>
            ))}
          </select>
        </Field>
        <Field label="Carb">
          <select value={draft.carb} onChange={(event) => update({ carb: event.target.value as Carb })} className={inputClass}>
            {CARBS.map((carb) => (
              <option key={carb}>{carb}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Cook time, minutes">
        <input
          inputMode="numeric"
          value={draft.cookMinutes}
          onChange={(event) => update({ cookMinutes: Number(event.target.value) || 0 })}
          className={inputClass}
        />
      </Field>
      {draft.cookMinutes > 30 ? (
        <p className="mt-2 text-sm text-ok">Over 30 minutes, so the weekly plan will not pick it on its own.</p>
      ) : null}

      <h2 className="mt-6 font-serif text-2xl">Ingredients</h2>
      <ul className="mt-2 space-y-2">
        {draft.ingredients.map((ingredient, index) => (
          <li key={index} className="grid grid-cols-[1fr_5rem_6.5rem] gap-2">
            <input
              aria-label="Ingredient"
              value={ingredient.item}
              onChange={(event) => updateIngredient(index, { item: event.target.value })}
              className={inputClass}
            />
            <input
              aria-label="Grams"
              inputMode="numeric"
              value={ingredient.grams}
              onChange={(event) => updateIngredient(index, { grams: Number(event.target.value) || 0 })}
              className={inputClass}
            />
            <select
              aria-label="Aisle"
              value={ingredient.aisle}
              onChange={(event) => updateIngredient(index, { aisle: event.target.value as Aisle })}
              className={inputClass}
            >
              {AISLES.map((aisle) => (
                <option key={aisle}>{aisle}</option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="mt-2 min-h-11 font-bold text-leaf"
        onClick={() => update({ ingredients: [...draft.ingredients, { item: '', grams: 0, aisle: 'pantry' }] })}
      >
        Add ingredient
      </button>

      <Field label="Steps, one per line">
        <textarea
          value={draft.steps.join('\n')}
          onChange={(event) => update({ steps: event.target.value.split('\n') })}
          rows={5}
          className={inputClass}
        />
      </Field>

      <h2 className="mt-6 font-serif text-2xl">Per regular plate</h2>
      <div className="mt-2 grid grid-cols-2 gap-3">
        {(
          [
            ['kcal', 'kcal'],
            ['protein', 'protein'],
            ['carbs', 'carbs'],
            ['fat', 'fat'],
            ['sugar', 'sugar'],
            ['fiber', 'fiber'],
          ] as const
        ).map(([key, label]) => (
          <Field key={key} label={label}>
            <input
              inputMode="decimal"
              value={draft.nutrition[key]}
              onChange={(event) =>
                update({ nutrition: { ...draft.nutrition, [key]: Number(event.target.value) || 0 } })
              }
              className={inputClass}
            />
          </Field>
        ))}
      </div>
      <Field label="Healthy, OK, or limit">
        <select value={draft.badge} onChange={(event) => update({ badge: event.target.value as Badge })} className={inputClass}>
          {BADGES.map((badge) => (
            <option key={badge}>{badge}</option>
          ))}
        </select>
      </Field>
      <Field label="Why that badge?">
        <input value={draft.badgeReason} onChange={(event) => update({ badgeReason: event.target.value })} className={inputClass} />
      </Field>
      <label className="mt-4 flex min-h-11 items-center gap-3 font-bold">
        <input
          type="checkbox"
          checked={draft.includeInPlan}
          onChange={(event) => update({ includeInPlan: event.target.checked })}
        />
        Repeat this in weekly plans
      </label>
      {error ? <p className="mt-3 text-sm font-bold text-limit">{error}</p> : null}
      <button type="submit" className="mt-4 min-h-12 w-full rounded-2xl bg-leaf font-extrabold text-white">
        Save dish
      </button>
    </form>
  )

  function updateIngredient(index: number, partial: Partial<Ingredient>) {
    update({
      ingredients: draft.ingredients.map((item, itemIndex) => (itemIndex === index ? { ...item, ...partial } : item)),
    })
  }
}

const inputClass = 'w-full rounded-2xl border border-line bg-card px-3 py-3'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="mt-3 block">
      <span className="text-sm font-extrabold">{label}</span>
      <span className="mt-1 block">{children}</span>
    </label>
  )
}

function blank(from: Recipe | undefined): Recipe {
  if (from) {
    return {
      ...from,
      id: from.builtIn ? '' : from.id,
      builtIn: false,
      includeInPlan: from.badge !== 'limit' && from.cookMinutes <= 30,
    }
  }
  return {
    id: '',
    name: '',
    builtIn: false,
    mealSlots: ['dinner'],
    protein: 'chicken',
    carb: 'roti',
    cookMinutes: 25,
    summary: '',
    ingredients: [{ item: '', grams: 100, aisle: 'protein' }],
    steps: [''],
    nutrition: { kcal: 0, protein: 0, carbs: 0, fat: 0, sugar: 0, fiber: 0 },
    badge: 'ok',
    badgeReason: '',
    hasVegetables: false,
    includeInPlan: true,
    updatedAt: new Date().toISOString(),
    deletedAt: null,
  }
}
