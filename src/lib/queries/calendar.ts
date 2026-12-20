import type { SupabaseClient } from "@supabase/supabase-js";
import type { CalendarDay, DaySummary, ISODate } from "@/types/domain";
import { monthRange, type ISOMonth } from "@/lib/calendar";

/**
 * Lecturas del calendario. Todo sale de la vista SQL `calendar_days` (Paso 0):
 * Postgres ya agrupa por fecha, así que traemos UNA fila por día con registros,
 * no cientos de food_logs y set_logs. Por eso el mes carga con una sola consulta.
 */

const COLUMNS = "log_date, has_food, has_workout, total_kcal, total_protein_g, total_carbs_g, total_fat_g, sets_done";

type Row = {
  log_date: string;
  has_food: boolean;
  has_workout: boolean;
  total_kcal: number | string;
  total_protein_g: number | string;
  total_carbs_g: number | string;
  total_fat_g: number | string | null;
  sets_done: number | string;
};

function toDay(r: Row): CalendarDay {
  return {
    log_date: r.log_date,
    has_food: r.has_food,
    has_workout: r.has_workout,
    totals: { kcal: Number(r.total_kcal), protein_g: Number(r.total_protein_g), carbs_g: Number(r.total_carbs_g), fat_g: Number(r.total_fat_g ?? 0) },
    sets_done: Number(r.sets_done),
  };
}

/** Días con registros del mes, indexados por fecha para pintar los puntos. */
export async function getMonthDays(
  supabase: SupabaseClient,
  month: ISOMonth,
): Promise<Record<ISODate, CalendarDay>> {
  const [from, to] = monthRange(month);
  const { data, error } = await supabase
    .from("calendar_days")
    .select(COLUMNS)
    .gte("log_date", from)
    .lte("log_date", to);
  if (error) throw error;
  return Object.fromEntries((data as Row[]).map((r) => [r.log_date, toDay(r)]));
}

/** Resumen de un día: macros contra la meta vigente y qué rutina entrenaste. */
export async function getDaySummary(
  supabase: SupabaseClient,
  date: ISODate,
  day: CalendarDay | null,
): Promise<DaySummary> {
  const [goalRes, sessionRes] = await Promise.all([
    supabase
      .from("user_goals")
      .select("valid_from, kcal, protein_g, carbs_g, fat_g")
      .lte("valid_from", date)
      .order("valid_from", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("workout_sessions")
      .select("routine:routine_days(day_number, name)")
      .eq("session_date", date)
      .maybeSingle(),
  ]);
  if (goalRes.error) throw goalRes.error;
  if (sessionRes.error) throw sessionRes.error;

  const g = goalRes.data;
  const routine = (sessionRes.data?.routine ?? null) as unknown as { day_number: number; name: string } | null;

  return {
    date,
    day,
    goal: g
      ? { valid_from: g.valid_from, kcal: Number(g.kcal), protein_g: Number(g.protein_g), carbs_g: Number(g.carbs_g), fat_g: g.fat_g === null ? null : Number(g.fat_g) }
      : null,
    routine: day?.has_workout ? routine : null,
  };
}
