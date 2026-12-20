-- =====================================================================
-- 0005: grasas, perfil corporal y peso semanal
--
-- * fat_g en metas, ingredientes y registros: el cuarto macro.
--   Las metas viejas quedan con fat_g = null ("sin meta de grasa").
-- * body_profiles: altura, año de nacimiento, sexo, actividad y objetivo.
--   Con eso la app estima tus calorías (Mifflin-St Jeor) y tus macros.
-- * body_weights: tu peso por fecha (una vez por día como máximo).
--   La app promedia por semana para ver la tendencia sin el ruido diario.
--
-- Se puede correr más de una vez sin romper nada.
-- =====================================================================

alter table public.user_goals add column if not exists fat_g numeric(6, 2) check (fat_g >= 0);
alter table public.meal_items add column if not exists fat_g numeric(6, 2) not null default 0 check (fat_g >= 0);
alter table public.food_logs  add column if not exists fat_g numeric(6, 2) not null default 0 check (fat_g >= 0);

create table if not exists public.body_profiles (
  user_id     uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  height_cm   numeric(5, 1) not null check (height_cm between 100 and 250),
  birth_year  smallint not null check (birth_year between 1900 and 2100),
  sex         text not null check (sex in ('male', 'female')),
  activity    text not null check (activity in ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  goal        text not null check (goal in ('maintain', 'bulk', 'cut')),
  updated_at  timestamptz not null default now()
);

create table if not exists public.body_weights (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date    date not null,
  weight_kg   numeric(5, 2) not null check (weight_kg between 25 and 300),
  created_at  timestamptz not null default now(),
  unique (user_id, log_date)
);

-- Mismas reglas de seguridad que el resto: solo tus filas.
do $$
declare
  t text;
begin
  foreach t in array array['body_profiles', 'body_weights'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows: all" on public.%I', t);
    execute format(
      'create policy "own rows: all" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end;
$$;

grant select, insert, update, delete on public.body_profiles, public.body_weights to authenticated;

-- Calendario: añade el total de grasa al final (create or replace solo permite columnas nuevas al final).
create or replace view public.calendar_days
with (security_invoker = true)
as
select
  coalesce(f.user_id, w.user_id)   as user_id,
  coalesce(f.log_date, w.log_date) as log_date,
  f.log_date is not null           as has_food,
  w.log_date is not null           as has_workout,
  coalesce(f.kcal, 0)              as total_kcal,
  coalesce(f.protein_g, 0)         as total_protein_g,
  coalesce(f.carbs_g, 0)           as total_carbs_g,
  coalesce(w.sets_done, 0)         as sets_done,
  coalesce(f.fat_g, 0)             as total_fat_g
from (
  select user_id, log_date,
         sum(kcal) as kcal, sum(protein_g) as protein_g, sum(carbs_g) as carbs_g, sum(fat_g) as fat_g
  from public.food_logs
  group by user_id, log_date
) f
full outer join (
  select s.user_id, s.session_date as log_date, count(*) as sets_done
  from public.workout_sessions s
  join public.set_logs l on l.session_id = s.id
  where l.reps is not null or l.weight_kg is not null
  group by s.user_id, s.session_date
) w on w.user_id = f.user_id and w.log_date = f.log_date;
