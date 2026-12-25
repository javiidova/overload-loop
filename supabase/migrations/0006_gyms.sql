-- =====================================================================
-- 0006: historial por gimnasio
--
-- Problema: 45 kg en el Peck Deck de un gimnasio no son 45 kg en el de otro
-- (cambian poleas, palancas y placas). Mezclarlos arruina sugerencias,
-- gráficas y récords.
--
-- * gyms: tus gimnasios. Solo uno es el actual (is_current).
-- * workout_sessions.gym_id: dónde entrenaste ese día. Si no se indica, un
--   trigger pone tu gimnasio actual.
-- * exercises.per_gym: true = máquina o polea (historial por gimnasio);
--   false = mancuernas, barra libre o peso corporal (historial compartido).
-- * get_ghost_sets: para ejercicios per_gym busca en el mismo gimnasio. Si ahí
--   nunca lo hiciste, devuelve el del otro gimnasio marcado con other_gym,
--   solo como referencia.
--
-- Se puede correr más de una vez sin romper nada.
-- =====================================================================

create table if not exists public.gyms (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 40),
  is_current  boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (id, user_id)
);

create unique index if not exists gyms_unique_name on public.gyms (user_id, lower(name));
create unique index if not exists gyms_one_current on public.gyms (user_id) where is_current;

alter table public.gyms enable row level security;
drop policy if exists "own rows: all" on public.gyms;
create policy "own rows: all" on public.gyms for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.gyms to authenticated;

alter table public.workout_sessions add column if not exists gym_id uuid;
alter table public.workout_sessions drop constraint if exists workout_sessions_gym_fkey;
alter table public.workout_sessions add constraint workout_sessions_gym_fkey
  foreign key (gym_id, user_id) references public.gyms (id, user_id);

alter table public.exercises add column if not exists per_gym boolean not null default true;

-- Sesión nueva sin gimnasio → tu gimnasio actual.
create or replace function public.set_session_gym()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.gym_id is null then
    select g.id into new.gym_id from public.gyms g where g.user_id = new.user_id and g.is_current;
  end if;
  return new;
end;
$$;

drop trigger if exists workout_sessions_gym on public.workout_sessions;
create trigger workout_sessions_gym
  before insert on public.workout_sessions
  for each row execute function public.set_session_gym();

-- Cambiar de gimnasio actual en un solo paso (nunca quedan dos ni ninguno).
create or replace function public.set_current_gym(p_gym_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.gyms where id = p_gym_id) then
    raise exception 'Gimnasio no encontrado';
  end if;
  update public.gyms set is_current = false where is_current and id <> p_gym_id;
  update public.gyms set is_current = true where id = p_gym_id;
end;
$$;

revoke execute on function public.set_current_gym(uuid) from public;
grant execute on function public.set_current_gym(uuid) to authenticated;

drop function if exists public.get_ghost_sets(uuid, date);
drop function if exists public.get_ghost_sets(uuid, date, uuid);

-- p_gym_id null = tu gimnasio actual.
create function public.get_ghost_sets(p_routine_day_id uuid, p_before date, p_gym_id uuid default null)
returns table (
  exercise_id    uuid,
  is_unilateral  boolean,
  session_date   date,
  set_number     smallint,
  weight_kg      numeric,
  reps           smallint,
  other_gym      boolean,
  gym_name       text
)
language sql
stable
set search_path = ''
as $$
  with target as (
    select coalesce(p_gym_id, (select g.id from public.gyms g where g.is_current limit 1)) as gym_id
  ),
  candidates as (
    select distinct l.exercise_id, l.is_unilateral, s.id as session_id, s.session_date, s.gym_id,
           (e.per_gym and s.gym_id is distinct from t.gym_id) as other_gym,
           (s.routine_day_id = p_routine_day_id and s.session_date >= p_before - 14) as preferred
    from public.set_logs l
    join public.workout_sessions s on s.id = l.session_id
    join public.exercises e on e.id = l.exercise_id
    cross join target t
    where s.session_date < p_before
      and l.reps is not null
      and l.exercise_id in (
        select re.exercise_id from public.routine_exercises re where re.routine_day_id = p_routine_day_id
      )
  ),
  picked as (
    -- Primero el mismo gimnasio; luego el mismo día de rutina; luego lo más reciente.
    select distinct on (c.exercise_id, c.is_unilateral) c.*
    from candidates c
    order by c.exercise_id, c.is_unilateral, c.other_gym, c.preferred desc nulls last, c.session_date desc
  )
  select l.exercise_id, l.is_unilateral, p.session_date, l.set_number, l.weight_kg,
         least(l.reps, coalesce(l.reps_left, l.reps))::smallint,
         p.other_gym, g.name
  from picked p
  join public.set_logs l
    on l.session_id = p.session_id
   and l.exercise_id = p.exercise_id
   and l.is_unilateral = p.is_unilateral
  left join public.gyms g on g.id = p.gym_id
  where l.reps is not null
  order by l.exercise_id, l.is_unilateral, l.set_number;
$$;

revoke execute on function public.get_ghost_sets(uuid, date, uuid) from public;
grant execute on function public.get_ghost_sets(uuid, date, uuid) to authenticated;
