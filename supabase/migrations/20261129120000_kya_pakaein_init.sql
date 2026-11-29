-- Kya Pakaein
-- One shared family login: both phones sign in with the same magic-link email,
-- so auth.uid() is the same and RLS shows the same rows.
--
-- Primary keys are client-generated text. Phones can insert while offline and
-- sync later without a round trip for an id. This is a family-sized dataset,
-- so time-ordered numeric ids are not worth the extra coordination.
-- updated_at is written by the client on purpose (last write wins). Do not add
-- a trigger that overwrites it.

create table public.family_members (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  name text not null,
  role text not null,
  age_years smallint,
  calorie_target integer not null,
  protein_target integer not null,
  sugar_limit integer not null,
  water_goal integer not null,
  weight_loss boolean not null default false,
  school_lunch_weekdays boolean not null default false,
  chai_cups numeric(4, 2) not null default 0.5,
  rotis_per_meal numeric(3, 1) not null default 2,
  curry_scale numeric(4, 2) not null default 1,
  breakfast_scale numeric(4, 2) not null default 1,
  rice_scale numeric(4, 2) not null default 0.75,
  fruit_scale numeric(4, 2) not null default 1,
  sort_order smallint not null default 0,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  constraint family_members_pkey primary key (user_id, id),
  constraint family_members_role_check check (role in ('man', 'woman', 'child_7_8', 'child_2_3')),
  constraint family_members_targets_check check (
    calorie_target > 0
    and protein_target > 0
    and sugar_limit > 0
    and water_goal >= 0
    and chai_cups >= 0
    and rotis_per_meal >= 0
    and curry_scale > 0
    and breakfast_scale > 0
    and rice_scale > 0
    and fruit_scale >= 0
  )
);

create table public.custom_recipes (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  name text not null,
  meal_slots text[] not null default '{}',
  protein text not null,
  carb text not null,
  cook_minutes smallint not null,
  summary text not null default '',
  ingredients jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  nutrition jsonb not null,
  badge text not null,
  badge_reason text not null default '',
  tip text,
  has_vegetables boolean not null default false,
  include_in_plan boolean not null default true,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  constraint custom_recipes_pkey primary key (user_id, id),
  constraint custom_recipes_badge_check check (badge in ('healthy', 'ok', 'limit')),
  constraint custom_recipes_protein_check check (
    protein in ('chicken', 'beef', 'mutton', 'fish', 'daal', 'chana', 'eggs', 'veg', 'dairy')
  ),
  constraint custom_recipes_carb_check check (carb in ('roti', 'rice', 'oats', 'besan', 'none')),
  constraint custom_recipes_minutes_check check (cook_minutes > 0 and cook_minutes <= 180),
  constraint custom_recipes_nutrition_object_check check (jsonb_typeof(nutrition) = 'object'),
  constraint custom_recipes_ingredients_array_check check (jsonb_typeof(ingredients) = 'array'),
  constraint custom_recipes_steps_array_check check (jsonb_typeof(steps) = 'array')
);

create table public.week_plans (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  seed integer not null default 1,
  days jsonb not null,
  updated_at timestamptz not null,
  constraint week_plans_pkey primary key (user_id, id),
  constraint week_plans_days_array_check check (jsonb_typeof(days) = 'array')
);

create table public.meal_logs (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  log_date date not null,
  member_id text not null,
  slot text not null,
  status text not null,
  recipe_id text,
  custom_name text,
  nutrition jsonb,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  constraint meal_logs_pkey primary key (user_id, id),
  constraint meal_logs_slot_check check (slot in ('breakfast', 'lunch', 'dinner', 'school', 'fruit', 'chai', 'milk')),
  constraint meal_logs_status_check check (status in ('planned', 'other', 'skipped'))
);

create index meal_logs_user_date_idx on public.meal_logs (user_id, log_date);

create table public.water_logs (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  log_date date not null,
  member_id text not null,
  glasses smallint not null,
  updated_at timestamptz not null,
  constraint water_logs_pkey primary key (user_id, id),
  constraint water_logs_glasses_check check (glasses >= 0 and glasses <= 30)
);

create index water_logs_user_date_idx on public.water_logs (user_id, log_date);

create table public.medicines (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  member_id text not null,
  name text not null,
  dose text not null default '',
  at_time text not null default '08:00',
  updated_at timestamptz not null,
  deleted_at timestamptz,
  constraint medicines_pkey primary key (user_id, id)
);

create index medicines_user_member_idx on public.medicines (user_id, member_id);

create table public.medicine_logs (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  log_date date not null,
  medicine_id text not null,
  taken boolean not null default false,
  updated_at timestamptz not null,
  constraint medicine_logs_pkey primary key (user_id, id)
);

create index medicine_logs_user_date_idx on public.medicine_logs (user_id, log_date);

create table public.preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  chai_sugar text not null default 'half',
  shop_checks jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null,
  constraint preferences_chai_sugar_check check (chai_sugar in ('none', 'half', 'full')),
  constraint preferences_shop_checks_object_check check (jsonb_typeof(shop_checks) = 'object')
);

comment on table public.family_members is 'People in one household. user_id is the shared login.';
comment on table public.week_plans is 'One row per Monday. days is the 7-day breakfast/lunch/dinner grid.';
comment on table public.custom_recipes is 'Dishes the family added. Built-in recipes stay in the app.';

alter table public.family_members enable row level security;
alter table public.custom_recipes enable row level security;
alter table public.week_plans enable row level security;
alter table public.meal_logs enable row level security;
alter table public.water_logs enable row level security;
alter table public.medicines enable row level security;
alter table public.medicine_logs enable row level security;
alter table public.preferences enable row level security;

create policy family_members_owner on public.family_members
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy custom_recipes_owner on public.custom_recipes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy week_plans_owner on public.week_plans
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy meal_logs_owner on public.meal_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy water_logs_owner on public.water_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy medicines_owner on public.medicines
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy medicine_logs_owner on public.medicine_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy preferences_owner on public.preferences
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on table public.family_members from public, anon;
revoke all on table public.custom_recipes from public, anon;
revoke all on table public.week_plans from public, anon;
revoke all on table public.meal_logs from public, anon;
revoke all on table public.water_logs from public, anon;
revoke all on table public.medicines from public, anon;
revoke all on table public.medicine_logs from public, anon;
revoke all on table public.preferences from public, anon;

grant select, insert, update, delete on table public.family_members to authenticated;
grant select, insert, update, delete on table public.custom_recipes to authenticated;
grant select, insert, update, delete on table public.week_plans to authenticated;
grant select, insert, update, delete on table public.meal_logs to authenticated;
grant select, insert, update, delete on table public.water_logs to authenticated;
grant select, insert, update, delete on table public.medicines to authenticated;
grant select, insert, update, delete on table public.medicine_logs to authenticated;
grant select, insert, update, delete on table public.preferences to authenticated;
