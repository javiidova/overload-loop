import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExerciseHistory } from "@/types/domain";
import { groupHistory } from "@/lib/progression";

/**
 * Lecturas de la pantalla Progreso. Gracias a que set_logs guarda el
 * exercise_id del CATÁLOGO (Paso 0), "Prensa" tiene un solo historial
 * aunque la hagas en D3 y en D6.
 */

/** Ejercicios de tu catálogo, con los que ya tienen registros primero. */
export async function getExerciseOptions(supabase: SupabaseClient) {
  const [exRes, usedRes] = await Promise.all([
    supabase.from("exercises").select("id, name").order("name"),
    supabase.from("set_logs").select("exercise_id").not("reps", "is", null),
  ]);
  if (exRes.error) throw exRes.error;
  if (usedRes.error) throw usedRes.error;

  const count = new Map<string, number>();
  for (const r of usedRes.data ?? []) count.set(r.exercise_id, (count.get(r.exercise_id) ?? 0) + 1);

  return (exRes.data ?? [])
    .map((e) => ({ id: e.id as string, name: e.name as string, logged: count.get(e.id) ?? 0 }))
    .sort((a, b) => Number(b.logged > 0) - Number(a.logged > 0) || a.name.localeCompare(b.name, "es"));
}

/**
 * Historial completo de un ejercicio, un punto por día entrenado.
 *  - Por gimnasio, si es máquina o polea (exercises.per_gym): 45 kg en una
 *    máquina no son 45 kg en otra. El gimnasio más reciente va primero.
 *  - Por modo: pasar de 47 kg con dos brazos a 15 kg con uno no es un retroceso.
 */
export async function getExerciseHistory(supabase: SupabaseClient, exerciseId: string): Promise<ExerciseHistory[]> {
  const [exRes, setsRes] = await Promise.all([
    supabase.from("exercises").select("per_gym").eq("id", exerciseId).single(),
    supabase
      .from("set_logs")
      // !inner = JOIN obligatorio: solo series con sesión (siempre la tienen).
      .select(
        "weight_kg, reps, reps_left, is_unilateral, session:workout_sessions!inner(session_date, gym:gyms(id, name))",
      )
      .eq("exercise_id", exerciseId)
      .not("reps", "is", null),
  ]);
  if (exRes.error) throw exRes.error;
  if (setsRes.error) throw setsRes.error;

  const rows = (setsRes.data ?? []).map((r) => {
    const session = r.session as unknown as { session_date: string; gym: { id: string; name: string } | null };
    return {
      gym: exRes.data.per_gym ? session.gym : null,
      unilateral: r.is_unilateral === true,
      date: session.session_date,
      weight_kg: r.weight_kg === null ? null : Number(r.weight_kg),
      // Unilateral: cuenta el lado más débil (si hiciste 10 y 8, tu serie vale 8).
      reps: Math.min(r.reps as number, (r.reps_left as number | null) ?? (r.reps as number)),
    };
  });
  return groupHistory(rows);
}
