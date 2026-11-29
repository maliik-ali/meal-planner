import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, ScreenHeader } from '../components/ui'
import { useStore } from '../lib/store'
import type { Recipe } from '../lib/types'

const ORDER = [
  'Yours',
  'Breakfast',
  'Chicken',
  'Daal',
  'Chana',
  'Fish',
  'Beef and mutton',
  'Eggs',
  'Vegetables',
  'Rice',
  'Sides',
]

function groupOf(recipe: Recipe): string {
  if (!recipe.builtIn) return 'Yours'
  if (recipe.mealSlots.length === 0) return 'Sides'
  if (recipe.carb === 'rice') return 'Rice'
  if (recipe.mealSlots.every((slot) => slot === 'breakfast')) return 'Breakfast'
  if (recipe.protein === 'chicken') return 'Chicken'
  if (recipe.protein === 'daal') return 'Daal'
  if (recipe.protein === 'chana') return 'Chana'
  if (recipe.protein === 'fish') return 'Fish'
  if (recipe.protein === 'beef' || recipe.protein === 'mutton') return 'Beef and mutton'
  if (recipe.protein === 'eggs') return 'Eggs'
  return 'Vegetables'
}

export function RecipesScreen() {
  const { recipes } = useStore()
  const [query, setQuery] = useState('')
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const visible = recipes.filter((recipe) => {
      if (recipe.deletedAt) return false
      if (!needle) return true
      return `${recipe.name} ${recipe.summary} ${recipe.protein}`.toLowerCase().includes(needle)
    })
    return ORDER.map((name) => ({ name, items: visible.filter((recipe) => groupOf(recipe) === name) })).filter(
      (group) => group.items.length > 0,
    )
  }, [query, recipes])

  return (
    <div>
      <ScreenHeader eyebrow="Library" title="Cook">
        <p className="mt-2 text-sm text-white/80">Healthy Pakistani dishes, all under 30 minutes, plus your own.</p>
      </ScreenHeader>
      <div className="px-4 pt-4">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search karahi, daal, bhindi…"
          aria-label="Search recipes"
          className="w-full rounded-2xl border border-line bg-card px-4 py-3"
        />
        <Link
          to="/recipes/new"
          className="mt-3 flex min-h-12 items-center justify-center rounded-2xl bg-leaf font-extrabold text-white"
        >
          Add a dish you cook
        </Link>
      </div>
      <div className="mt-4 space-y-5 px-4 pb-4">
        {groups.map((group) => (
          <section key={group.name}>
            <h2 className="font-serif text-2xl">{group.name}</h2>
            <ul className="mt-2 space-y-2">
              {group.items.map((recipe) => (
                <li key={recipe.id}>
                  <Link to={`/recipes/${recipe.id}`} className="flex items-center justify-between gap-3 rounded-3xl bg-card px-4 py-3">
                    <span>
                      <span className="block font-extrabold">{recipe.name}</span>
                      <span className="line-clamp-2 text-sm text-muted">
                        {recipe.cookMinutes} min · {recipe.summary}
                      </span>
                    </span>
                    <Badge badge={recipe.badge} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {groups.length === 0 ? <p className="text-muted">No dishes match that.</p> : null}
      </div>
    </div>
  )
}
