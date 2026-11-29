import type { Aisle, ChaiSugar, Ingredient, MealSlot, Member, Recipe, WeekPlan } from './types'
import { eatsAtSchool, mealFactor } from './nutrition'
import { formatAmount } from './format'

export interface ShopLine {
  key: string
  label: string
  aisle: Aisle
  grams: number
  detail: string
  sample: Ingredient
}

const AISLE_ORDER: Aisle[] = ['protein', 'veg', 'fruit', 'dairy', 'pantry']

export const AISLE_LABEL: Record<Aisle, string> = {
  protein: 'Proteins',
  veg: 'Vegetables',
  fruit: 'Fruit',
  dairy: 'Dairy',
  pantry: 'Pantry',
}

function eaters(members: Member[], date: string, slot: MealSlot): Member[] {
  return members.filter((member) => member.deletedAt == null && !eatsAtSchool(member, date, slot))
}

export function buildShoppingList(input: {
  plan: WeekPlan
  members: Member[]
  recipes: Recipe[]
  sugar: ChaiSugar
}): ShopLine[] {
  const totals = new Map<string, { grams: number; ingredient: Ingredient }>()
  const add = (ingredient: Ingredient, grams: number) => {
    if (grams <= 0) return
    const current = totals.get(ingredient.item)
    if (current) current.grams += grams
    else totals.set(ingredient.item, { grams, ingredient })
  }

  const members = input.members.filter((member) => member.deletedAt == null)
  const byId = new Map(input.recipes.map((recipe) => [recipe.id, recipe]))

  for (const day of input.plan.days) {
    for (const slot of ['breakfast', 'lunch', 'dinner'] as const) {
      const recipe = byId.get(day[slot].recipeId)
      if (!recipe) continue
      const people = eaters(members, day.date, slot)
      for (const member of people) {
        const factor = mealFactor(member, recipe, slot)
        for (const ingredient of recipe.ingredients) add(ingredient, ingredient.grams * factor)
        if (slot !== 'breakfast' && recipe.carb === 'roti') {
          add(
            { item: 'Whole wheat chapati atta', grams: 40, aisle: 'pantry' },
            40 * member.rotisPerMeal,
          )
        }
      }
    }
  }

  for (const member of members) {
    add({ item: 'Apple or seasonal fruit', grams: 150, aisle: 'fruit' }, 150 * member.fruitScale * 7)
    add({ item: 'Milk 1.5%', grams: 1, aisle: 'dairy' }, 200 * member.chaiCups * 7)
    add({ item: 'Tea', grams: 2, aisle: 'pantry' }, 2 * (member.chaiCups > 0 ? 7 : 0))
    const tsp = input.sugar === 'none' ? 0 : input.sugar === 'half' ? 0.5 : 1
    add({ item: 'Sugar', grams: 4, aisle: 'pantry' }, 4 * tsp * member.chaiCups * 7)
  }

  const lines: ShopLine[] = []
  for (const [label, value] of totals) {
    lines.push({
      key: label,
      label,
      aisle: value.ingredient.aisle,
      grams: value.grams,
      detail: formatAmount(value.ingredient, value.grams),
      sample: value.ingredient,
    })
  }
  lines.sort((a, b) => AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle) || a.label.localeCompare(b.label))
  return lines
}

export function shopDetail(line: ShopLine): string {
  if (line.label === 'Tea') return '1 box of black tea'
  if (line.label === 'Milk 1.5%') return `${trimNum(line.grams / 1000)} L for chai`
  if (line.label === 'Sugar') return `${Math.round(line.grams)} g — for the chai you chose`
  return line.detail
}

function trimNum(n: number): string {
  return String(Math.round(n * 10) / 10)
}

export function groupShopping(lines: ShopLine[]): Array<{ aisle: Aisle; label: string; items: ShopLine[] }> {
  return AISLE_ORDER.map((aisle) => ({
    aisle,
    label: AISLE_LABEL[aisle],
    items: lines.filter((line) => line.aisle === aisle),
  })).filter((group) => group.items.length > 0)
}
