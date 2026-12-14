-- =====================================================================
-- Overload · Migración 0001 · Esquema inicial
-- ---------------------------------------------------------------------
-- Ejecutar en Supabase: Dashboard > SQL Editor > New query > Run.
-- (Más adelante, con la CLI: `supabase db push`.)
--
-- Organización en 2 capas:
--   A) PLAN (plantillas por usuario): metas, comidas, ingredientes,
--      ejercicios y rutina semanal. Cambian poco.
--   B) REGISTROS (historial por fecha): lo que comiste y lo que
--      levantaste cada día. Crecen todos los días.
--
-- Seguridad: todas las tablas llevan `user_id` y RLS activado.
-- Cada usuario solo puede ver y modificar sus propias filas.
-- =====================================================================


-- ---------------------------------------------------------------------
-- A) PLAN
-- ---------------------------------------------------------------------

-- Metas diarias. Se versionan con `valid_from` para que, si cambias de
-- 1919.5 kcal a 2200 kcal, los días antiguos se sigan comparando con la
-- meta que tenías ese día.
create table public.user_goals (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  valid_from  date not null default current_date,
  kcal        numeric(7, 2) not null check (kcal > 0),
  protein_g   numeric(6, 2) not null check (protein_g >= 0),
  carbs_g     numeric(6, 2) not null check (carbs_g >= 0),
  created_at  timestamptz not null default now(),
  unique (user_id, valid_from)
);

-- Bloques de comida del plan: Desayuno, Post Entreno, Almuerzo, Cena.
create table public.meals (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 60),
  position    smallint not null default 0,
  is_active   boolean not null default true,   -- "borrado suave": no rompe el historial
  created_at  timestamptz not null default now(),
  unique (id, user_id)                         -- permite FKs compuestas (ver abajo)
);

-- Ingredientes de cada bloque (Leche 200ml, 4 Huevos, ...).
create table public.meal_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meal_id     uuid not null,
  name        text not null check (char_length(name) between 1 and 80),
  kcal        numeric(7, 2) not null check (kcal >= 0),
  protein_g   numeric(6, 2) not null check (protein_g >= 0),
  carbs_g     numeric(6, 2) not null check (carbs_g >= 0),
  position    smallint not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  unique (id, user_id),
  -- FK compuesta: el ingrediente solo puede colgar de una comida del MISMO usuario.
  foreign key (meal_id, user_id) references public.meals (id, user_id) on delete cascade
);

-- Catálogo de ejercicios. Un ejercicio existe UNA sola vez aunque aparezca
-- en varios días (Press Inclinado está en D1 y D5). Así el historial de
-- progresión y las gráficas se calculan por ejercicio, no por día.
create table public.exercises (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  created_at  timestamptz not null default now(),
  unique (user_id, name),
  unique (id, user_id)
);

-- Días de la rutina semanal: D1 PUSH ... D7 DESCANSO.
create table public.routine_days (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day_number  smallint not null check (day_number between 1 and 7),  -- 1 = lunes ... 7 = domingo
  name        text not null check (char_length(name) between 1 and 40),
  is_rest     boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (user_id, day_number),
  unique (id, user_id)
);

-- Qué ejercicios lleva cada día, en qué orden, cuántas series y qué rango.
create table public.routine_exercises (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  routine_day_id  uuid not null,
  exercise_id     uuid not null,
  position        smallint not null default 0,
  sets            smallint not null check (sets between 1 and 10),
  min_reps        smallint not null check (min_reps > 0),
  max_reps        smallint not null,
  rest_seconds    smallint not null default 180 check (rest_seconds >= 0),  -- 3 min
  created_at      timestamptz not null default now(),
  check (max_reps >= min_reps),
  unique (routine_day_id, exercise_id),
  foreign key (routine_day_id, user_id) references public.routine_days (id, user_id) on delete cascade,
  foreign key (exercise_id, user_id)    references public.exercises (id, user_id)    on delete cascade
);


-- ---------------------------------------------------------------------
-- B) REGISTROS POR FECHA
-- ---------------------------------------------------------------------

-- Todo lo que comiste un día, en UNA sola tabla:
--   source = 'plan'   -> ingrediente marcado del checklist (meal_item_id lleno)
--   source = 'custom' -> alimento extra escrito a mano      (meal_item_id null)
-- Los macros se COPIAN (snapshot) al registrar. Si mañana editas "4 Huevos",
-- los días pasados no cambian. Totales del día = SUM(kcal) WHERE log_date = X.
create table public.food_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date      date not null,
  source        text not null check (source in ('plan', 'custom')),
  meal_item_id  uuid,
  name          text not null check (char_length(name) between 1 and 80),
  kcal          numeric(7, 2) not null check (kcal >= 0),
  protein_g     numeric(6, 2) not null check (protein_g >= 0),
  carbs_g       numeric(6, 2) not null check (carbs_g >= 0),
  created_at    timestamptz not null default now(),
  check ((source = 'plan') = (meal_item_id is not null)),
  foreign key (meal_item_id, user_id) references public.meal_items (id, user_id)
);

-- Un ingrediente del plan solo se puede marcar una vez por día
-- (marcar = INSERT, desmarcar = DELETE).
create unique index food_logs_one_check_per_day
  on public.food_logs (user_id, log_date, meal_item_id)
  where meal_item_id is not null;

create index food_logs_user_date on public.food_logs (user_id, log_date);

-- Una sesión por fecha: guarda qué día de rutina elegiste esa fecha.
-- Por defecto la app propone el día según el día de la semana, pero
-- puedes cambiarlo (ej. hiciste PULL un jueves).
create table public.workout_sessions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_date    date not null,
  routine_day_id  uuid,
  notes           text check (char_length(notes) <= 500),
  created_at      timestamptz not null default now(),
  unique (user_id, session_date),
  unique (id, user_id),
  foreign key (routine_day_id, user_id) references public.routine_days (id, user_id)
);

-- Cada serie registrada: S1, S2, S3... con carga y repeticiones.
-- Se guarda `exercise_id` (catálogo), no el id del día, para poder
-- consultar "todo mi historial de Prensa" sin importar si fue D3 o D6.
create table public.set_logs (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id   uuid not null,
  exercise_id  uuid not null,
  set_number   smallint not null check (set_number between 1 and 10),
  weight_kg    numeric(6, 2) check (weight_kg >= 0),
  reps         smallint check (reps >= 0),
  completed_at timestamptz,                       -- se llena al tocar "✓": dispara el temporizador
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (session_id, exercise_id, set_number),   -- permite UPSERT al escribir en el input
  foreign key (session_id, user_id)  references public.workout_sessions (id, user_id) on delete cascade,
  foreign key (exercise_id, user_id) references public.exercises (id, user_id)
);

create index set_logs_user_exercise on public.set_logs (user_id, exercise_id);
create index workout_sessions_user_day_date
  on public.workout_sessions (user_id, routine_day_id, session_date desc);

-- Mantener updated_at al día en cada edición de una serie.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_logs_updated_at
  before update on public.set_logs
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- C) VISTA PARA EL CALENDARIO
-- ---------------------------------------------------------------------
-- Un renglón por fecha con registros: ¿hubo macros? ¿hubo entreno?
-- security_invoker = true hace que la vista respete el RLS de quien consulta.
create view public.calendar_days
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
  coalesce(w.sets_done, 0)         as sets_done
from (
  select user_id, log_date,
         sum(kcal) as kcal, sum(protein_g) as protein_g, sum(carbs_g) as carbs_g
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


-- ---------------------------------------------------------------------
-- C2) GHOST MODE: "la semana pasada en esta misma sesión"
-- ---------------------------------------------------------------------
-- Para una fecha y un día de rutina (ej. D2 PULL el 2026-12-15), devuelve
-- las series de la sesión ANTERIOR más reciente de ese mismo día de rutina.
-- En una semana normal es exactamente "la semana pasada"; si faltaste una
-- semana, compara con la última vez que hiciste esa sesión.
-- Es SECURITY INVOKER (por defecto): corre con tus permisos, así que el RLS
-- de workout_sessions y set_logs sigue aplicando.
create function public.get_ghost_sets(p_routine_day_id uuid, p_before date)
returns table (
  exercise_id   uuid,
  session_date  date,
  set_number    smallint,
  weight_kg     numeric,
  reps          smallint
)
language sql
stable
set search_path = ''
as $$
  with prev as (
    select s.id, s.session_date
    from public.workout_sessions s
    where s.routine_day_id = p_routine_day_id
      and s.session_date < p_before
      and exists (select 1 from public.set_logs l where l.session_id = s.id and l.reps is not null)
    order by s.session_date desc
    limit 1
  )
  select l.exercise_id, prev.session_date, l.set_number, l.weight_kg, l.reps
  from prev
  join public.set_logs l on l.session_id = prev.id
  where l.reps is not null
  order by l.exercise_id, l.set_number;
$$;


-- ---------------------------------------------------------------------
-- D) ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
-- Misma regla para todas las tablas: solo tus filas.
-- `(select auth.uid())` en lugar de `auth.uid()` es la forma recomendada
-- por Supabase: Postgres la evalúa una vez por consulta, no por fila.
do $$
declare
  t text;
begin
  foreach t in array array[
    'user_goals', 'meals', 'meal_items', 'exercises', 'routine_days',
    'routine_exercises', 'food_logs', 'workout_sessions', 'set_logs'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);

    execute format(
      'create policy "own rows: select" on public.%I for select to authenticated
         using ((select auth.uid()) = user_id)', t);

    execute format(
      'create policy "own rows: insert" on public.%I for insert to authenticated
         with check ((select auth.uid()) = user_id)', t);

    execute format(
      'create policy "own rows: update" on public.%I for update to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)', t);

    execute format(
      'create policy "own rows: delete" on public.%I for delete to authenticated
         using ((select auth.uid()) = user_id)', t);

    execute format('create index if not exists %I on public.%I (user_id)', t || '_user_id_idx', t);
  end loop;
end;
$$;


-- ---------------------------------------------------------------------
-- E) PERMISOS PARA LA DATA API
-- ---------------------------------------------------------------------
-- RLS decide QUÉ FILAS ves; GRANT decide si el rol puede tocar la TABLA.
-- Los proyectos nuevos de Supabase ya no exponen las tablas automáticamente,
-- así que damos acceso explícito solo al rol `authenticated` (usuarios con
-- sesión). El rol `anon` (sin sesión) no recibe nada: sin login no hay datos.
grant usage on schema public to authenticated;

grant select, insert, update, delete on
  public.user_goals, public.meals, public.meal_items, public.exercises,
  public.routine_days, public.routine_exercises, public.food_logs,
  public.workout_sessions, public.set_logs
to authenticated;

grant select on public.calendar_days to authenticated;

revoke execute on function public.get_ghost_sets(uuid, date) from public;
grant execute on function public.get_ghost_sets(uuid, date) to authenticated;
