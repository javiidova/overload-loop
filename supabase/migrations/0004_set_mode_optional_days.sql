-- =====================================================================
-- 0004: modo por serie (bilateral / unilateral) y días opcionales
--
-- * set_logs.is_unilateral: cada serie recuerda CÓMO la hiciste.
--   Antes el modo vivía solo en la rutina (routine_exercises), así que si
--   cambiabas de 2 manos (47 kg) a 1 mano (15 kg), el historial se mezclaba.
--   Ahora Progreso, Ghost Mode y la recomendación comparan solo series del
--   mismo modo.
-- * routine_days.is_optional: días "si puedo" (ej. pull suave en casa).
--   Si los haces, cuentan; si no, el aviso de "te quedó pendiente" los ignora.
-- * get_ghost_sets ahora busca, por ejercicio y modo, la última vez que lo
--   hiciste. Prefiere la sesión del mismo día de rutina si es de las últimas
--   2 semanas (mismo orden y fatiga); si no, la más reciente de cualquier día.
--
-- Se puede correr más de una vez sin romper nada.
-- =====================================================================

alter table public.set_logs
  add column if not exists is_unilateral boolean not null default false;

alter table public.routine_days
  add column if not exists is_optional boolean not null default false;

-- Historial: las series con reps por lado (reps_left) se hicieron a una mano.
update public.set_logs set is_unilateral = true
where reps_left is not null and not is_unilateral;

-- Red de seguridad: una serie con reps por lado SIEMPRE es unilateral,
-- aunque la guarde una versión vieja de la app.
create or replace function public.set_logs_mode()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.reps_left is not null then
    new.is_unilateral = true;
  end if;
  return new;
end;
$$;

drop trigger if exists set_logs_mode on public.set_logs;
create trigger set_logs_mode
  before insert or update on public.set_logs
  for each row execute function public.set_logs_mode();

drop function if exists public.get_ghost_sets(uuid, date);

create function public.get_ghost_sets(p_routine_day_id uuid, p_before date)
returns table (
  exercise_id    uuid,
  is_unilateral  boolean,
  session_date   date,
  set_number     smallint,
  weight_kg      numeric,
  reps           smallint
)
language sql
stable
set search_path = ''
as $$
  with candidates as (
    select distinct l.exercise_id, l.is_unilateral, s.id as session_id, s.session_date,
           (s.routine_day_id = p_routine_day_id and s.session_date >= p_before - 14) as preferred
    from public.set_logs l
    join public.workout_sessions s on s.id = l.session_id
    where s.session_date < p_before
      and l.reps is not null
      and l.exercise_id in (
        select re.exercise_id from public.routine_exercises re where re.routine_day_id = p_routine_day_id
      )
  ),
  picked as (
    select distinct on (c.exercise_id, c.is_unilateral) c.*
    from candidates c
    order by c.exercise_id, c.is_unilateral, c.preferred desc, c.session_date desc
  )
  select l.exercise_id, l.is_unilateral, p.session_date, l.set_number, l.weight_kg,
         least(l.reps, coalesce(l.reps_left, l.reps))::smallint
  from picked p
  join public.set_logs l
    on l.session_id = p.session_id
   and l.exercise_id = p.exercise_id
   and l.is_unilateral = p.is_unilateral
  where l.reps is not null
  order by l.exercise_id, l.is_unilateral, l.set_number;
$$;

revoke execute on function public.get_ghost_sets(uuid, date) from public;
grant execute on function public.get_ghost_sets(uuid, date) to authenticated;
