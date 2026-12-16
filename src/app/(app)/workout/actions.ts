"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isISODate } from "@/lib/dates";

/**
 * Server Action del módulo de Rutina: guarda UNA serie.
 *
 * 1. Se asegura de que exista la sesión del día (upsert por user_id + fecha).
 * 2. Hace upsert de la serie por (sesión, ejercicio, número de serie):
 *    escribir de nuevo en la misma serie la actualiza, no la duplica.
 * 3. `completed` = tocaste ✓ → guardamos completed_at (y el cliente arranca el descanso).
 */

const UUID_RE = /^[0-9a-f-]{36}$/i;

export interface SaveSetInput {
  date: string;
  routineDayId: string;
  exerciseId: string;
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
  completed: boolean;
}

export async function saveSet(input: SaveSetInput) {
  const { date, routineDayId, exerciseId, setNumber, completed } = input;
  if (!isISODate(date)) throw new Error("Fecha inválida");
  if (!UUID_RE.test(routineDayId) || !UUID_RE.test(exerciseId)) throw new Error("Id inválido");
  if (!Number.isInteger(setNumber) || setNumber < 1 || setNumber > 10) throw new Error("Serie inválida");
  const weightKg = clean(input.weightKg, 999, 0.25);
  const reps = clean(input.reps, 200, 1);

  const supabase = await createClient();

  // La sesión del día. Si cambias de día de rutina, se actualiza routine_day_id.
  const { data: session, error: sError } = await supabase
    .from("workout_sessions")
    .upsert({ session_date: date, routine_day_id: routineDayId }, { onConflict: "user_id,session_date" })
    .select("id")
    .single();
  if (sError) throw sError;

  const { error } = await supabase.from("set_logs").upsert(
    {
      session_id: session.id,
      exercise_id: exerciseId,
      set_number: setNumber,
      weight_kg: weightKg,
      reps,
      completed_at: completed ? new Date().toISOString() : null,
    },
    { onConflict: "session_id,exercise_id,set_number" },
  );
  if (error) throw error;
  refresh();
}

/** null o número dentro de rango, redondeado al paso (0.25 kg, 1 rep). */
function clean(n: number | null, max: number, step: number): number | null {
  if (n === null || !Number.isFinite(n) || n < 0) return null;
  return Math.min(max, Math.round(n / step) * step);
}
