import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { useStore, StoreProvider } from './lib/store'
import { FamilyScreen } from './screens/FamilyScreen'
import { RecipeDetailScreen } from './screens/RecipeDetailScreen'
import { RecipeFormScreen } from './screens/RecipeFormScreen'
import { RecipesScreen } from './screens/RecipesScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { SummaryScreen } from './screens/SummaryScreen'
import { TodayScreen } from './screens/TodayScreen'
import { WeekScreen } from './screens/WeekScreen'

function Gate() {
  const { ready } = useStore()
  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center bg-leaf px-6 text-center text-white">
        <div>
          <p className="font-serif text-4xl">Kya Pakaein</p>
          <p className="mt-2 text-white/80">Setting the table…</p>
        </div>
      </div>
    )
  }
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<TodayScreen />} />
        <Route path="/week" element={<WeekScreen />} />
        <Route path="/recipes" element={<RecipesScreen />} />
        <Route path="/recipes/new" element={<RecipeFormScreen />} />
        <Route path="/recipes/:id/edit" element={<RecipeFormScreen />} />
        <Route path="/recipes/:id" element={<RecipeDetailScreen />} />
        <Route path="/summary" element={<SummaryScreen />} />
        <Route path="/family" element={<FamilyScreen />} />
        <Route path="/settings" element={<SettingsScreen />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Gate />
      </BrowserRouter>
    </StoreProvider>
  )
}
