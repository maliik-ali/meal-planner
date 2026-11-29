import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Disclaimer } from '../components/ui'
import { formatAmount } from '../lib/format'
import { fmt } from '../lib/nutrition'
import { activeMembers } from '../lib/score'
import { useStore } from '../lib/store'

export function RecipeDetailScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const store = useStore()
  const recipe = store.recipes.find((item) => item.id === id && item.deletedAt == null)
  const members = activeMembers(store.members)
  const suggested = Math.max(
    1,
    Math.round(members.reduce((sum, member) => sum + member.curryScale, 0) * 2) / 2,
  )
  const [servings, setServings] = useState(suggested)

  if (!recipe) {
    return (
      <div className="px-5 pt-[calc(env(safe-area-inset-top)+1rem)]">
        <button type="button" onClick={() => navigate(-1)} className="min-h-11 font-bold text-leaf">
          Back
        </button>
        <p className="mt-4">That dish is not in the library.</p>
      </div>
    )
  }

  return (
    <article className="px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
      <button type="button" onClick={() => navigate(-1)} className="min-h-11 font-bold text-leaf">
        Back
      </button>
      <div className="mt-1 flex items-start justify-between gap-3">
        <h1 className="font-serif text-4xl leading-none">{recipe.name}</h1>
        <Badge badge={recipe.badge} large />
      </div>
      <p className="mt-3 text-sm font-bold text-muted">
        {recipe.cookMinutes} min · {recipe.protein} · {recipe.carb === 'roti' ? 'with roti' : recipe.carb}
      </p>
      <p className="mt-3 text-lg leading-relaxed">{recipe.summary}</p>
      <p className="mt-2 text-sm leading-relaxed">{recipe.badgeReason}</p>
      {recipe.tip ? <p className="mt-2 rounded-2xl bg-saffron-soft px-3 py-2 text-sm">{recipe.tip}</p> : null}

      <section className="mt-5 rounded-3xl bg-card p-4">
        <h2 className="font-serif text-2xl">One regular plate</h2>
        <p className="mt-1 text-sm text-muted">
          {recipe.mealSlots.includes('breakfast') || recipe.mealSlots.length === 0
            ? 'These numbers are one adult plate. Today scales them for Malik, Samra, and the children.'
            : recipe.carb === 'rice'
              ? 'This is one cup, salad included. Today shows a smaller cup for the children.'
              : 'This is the curry only. Rotis are added on Today, on top of these numbers.'}
        </p>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          {(
            [
              ['kcal', recipe.nutrition.kcal],
              ['protein', recipe.nutrition.protein],
              ['carbs', recipe.nutrition.carbs],
              ['fat', recipe.nutrition.fat],
              ['sugar', recipe.nutrition.sugar],
              ['fibre', recipe.nutrition.fiber],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-cream px-2 py-3">
              <dt className="text-[11px] font-extrabold uppercase tracking-wide text-muted">{label}</dt>
              <dd className="font-serif text-2xl tabular-nums">{fmt(value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif text-2xl">Ingredients</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Fewer plates"
              onClick={() => setServings((value) => Math.max(1, Math.round((value - 0.5) * 2) / 2))}
              className="grid h-11 w-11 place-items-center rounded-full bg-card font-extrabold"
            >
              −
            </button>
            <span className="min-w-16 text-center text-sm font-extrabold tabular-nums">{servings} plates</span>
            <button
              type="button"
              aria-label="More plates"
              onClick={() => setServings((value) => Math.min(12, Math.round((value + 0.5) * 2) / 2))}
              className="grid h-11 w-11 place-items-center rounded-full bg-card font-extrabold"
            >
              +
            </button>
          </div>
        </div>
        <p className="text-sm text-muted">Scaled from one regular plate. Cook it as one pot.</p>
        <ul className="mt-2 divide-y divide-line rounded-3xl bg-card px-4">
          {recipe.ingredients.map((ingredient) => (
            <li key={`${ingredient.item}-${ingredient.grams}`} className="flex justify-between gap-3 py-3">
              <span className="font-bold">{ingredient.item}</span>
              <span className="shrink-0 tabular-nums text-muted">{formatAmount(ingredient, ingredient.grams * servings)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-5">
        <h2 className="font-serif text-2xl">Steps</h2>
        <ol className="mt-2 space-y-3">
          {recipe.steps.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-leaf font-extrabold text-white">
                {index + 1}
              </span>
              <p className="pt-1 leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-6 grid gap-2">
        {recipe.builtIn ? (
          <Link
            to={`/recipes/new?from=${recipe.id}`}
            className="flex min-h-12 items-center justify-center rounded-2xl bg-leaf font-extrabold text-white"
          >
            Make my version
          </Link>
        ) : (
          <>
            <Link
              to={`/recipes/${recipe.id}/edit`}
              className="flex min-h-12 items-center justify-center rounded-2xl bg-leaf font-extrabold text-white"
            >
              Edit this dish
            </Link>
            <button
              type="button"
              className="min-h-11 font-bold text-limit"
              onClick={() => {
                store.removeRecipe(recipe.id)
                navigate('/recipes')
              }}
            >
              Remove from the library
            </button>
          </>
        )}
      </div>
      <div className="py-6">
        <Disclaimer />
      </div>
    </article>
  )
}
