# Kya Pakaein

A mobile-first meal planner for a family in Stuttgart that wants healthy Pakistani food without deciding at 9:00 what to cook.

It plans breakfast (7:00), lunch, and dinner (~5:00) for the week, with simple recipes, portion guidance, and a weekly health score. The kids’ weekday lunch is treated as school or Kita. Rice shows up once. Roti is the usual carb. Everything works with no network after the first load.

Nutrition figures are estimates for home cooking, not a lab analysis and not medical advice.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173) and resize to a phone, or use Safari on an iPhone.

```bash
npm test
npm run build
npm run preview
```

`npm run build` typechecks and writes a production app to `dist/`, including the service worker.

## Add it to an iPhone 15 Pro Max

1. Deploy it, or open the preview from the phone (localhost only works on the computer).
2. Open the site in **Safari**.
3. Tap **Share → Add to Home Screen**.
4. Open **Kya Pakaein** from the icon.

The app uses `standalone` display, an apple touch icon, and safe-area padding so the header and tab bar clear the notch and the home indicator. After the first successful load, airplane mode still opens Today, the week, recipes, and the score. Data lives in IndexedDB on that phone.

iOS will not fire a 9:00 local notification from a site that has no push server. The Settings screen explains that. Today’s menu is the reminder.

## Deploy on Vercel

The project is Vite. Import the Git repository in Vercel and leave the defaults:

- Build command: `npm run build`
- Output directory: `dist`

`vercel.json` rewrites routes to `index.html` so a refresh on `/week` still opens the app. No Supabase variables are required. Without them the app stays on the phone.

## Turn on Supabase (optional)

Both phones should sign in with the **same email**. That shared login is the family: Row Level Security only returns rows for `auth.uid()`.

1. Create a Supabase project.
2. In the SQL editor, run `supabase/migrations/20261129120000_kya_pakaein_init.sql` (or `supabase db push` if you use the CLI).
3. In Authentication → Providers, enable Email. In URL configuration, add:
   - `http://localhost:5173`
   - `https://<your-app>.vercel.app`
4. Set these environment variables locally and in Vercel. Either pair works:

```bash
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
```

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

Use the anon key, not the service role key. Restart `npm run dev` or redeploy after setting them.

5. On the phone, open Settings and send yourself a magic link. Open the link on that phone. Do the same on the other phone with the same email.

The app still works offline. When a phone is back online it pushes and pulls family members, your own recipes, the week plan, meal logs, water, medicines, chai sugar, and the shopping ticks. If both phones edited the same thing, the later `updated_at` wins.

A JSON backup in Settings is the other way to move data, and it does not need Supabase.

## What’s in the app

- **Today** — the meal to cook next, breakfast, lunch, and dinner, each with a healthy / OK / limit reason, a short recipe, and calories, protein, carbs, fat, sugar, and fibre for Malik, Samra, and the children. Tick a meal as eaten as planned, something else, or skipped.
- **Week** — a generated 7-day plan (chicken a few times, daal and chana, fish once, beef once, eggs, vegetables every day, rice once). Swap a meal, lock it, or regenerate. The shopping list is the plan, minus weekday school lunches.
- **Cook** — about 50 dishes, all 30 minutes or under, plus any dish you add (name, ingredients, nutrition) so it can come back in a later plan.
- **Score** — a weekly number, how many days were healthy, and protein and sugar charts. “If we follow it” scores the plan. “What we logged” scores only the meals you ticked.
- **Family** — editable names and targets (Malik’s are set for some weight loss), water glasses, and a medicine or vitamin checklist with a streak.

Chai defaults to Malik’s full cup and a half cup for everyone else, with half a teaspoon of sugar as the lighter habit. Whole fruit replaces juice. Paratha stays in the library and is marked Limit; the plan uses roti, eggs, cheela, or oats instead.
