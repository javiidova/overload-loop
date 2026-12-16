-- =====================================================================
-- 0002: ejercicios unilaterales (un brazo / una pierna a la vez)
--
-- * routine_exercises.is_unilateral: el ejercicio se registra por lado.
-- * set_logs.reps_left: reps del lado izquierdo. `reps` sigue siendo el
--   lado derecho (o ambos, si el ejercicio no es unilateral). Así todo lo
--   que ya existe sigue funcionando sin cambios.
-- * Ghost Mode y progreso miden el lado más débil: least(reps, reps_left).
--
-- Se puede correr más de una vez sin romper nada.
-- =====================================================================

alter table public.routine_exercises
  add column if not exists is_unilateral boolean not null default false;

alter table public.set_logs
  add column if not exists reps_left smallint check (reps_left >= 0);

-- Misma firma que en 0001: solo cambia cómo se calculan las reps.
create or replace function public.get_ghost_sets(p_routine_day_id uuid, p_before date)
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
  select l.exercise_id, prev.session_date, l.set_number, l.weight_kg,
         least(l.reps, coalesce(l.reps_left, l.reps))::smallint
  from prev
  join public.set_logs l on l.session_id = prev.id
  where l.reps is not null
  order by l.exercise_id, l.set_number;
$$;
