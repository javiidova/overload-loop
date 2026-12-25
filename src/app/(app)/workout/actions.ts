"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isISODate, todayISO } from "@/lib/dates";

/**
 * Server Action del módulo de Rutina: guarda UNA serie.
 *
 * 1. Se asegura de que exista la sesión del día (upsert por user_id + fecha).
 * 2. Hace upsert de la serie por (sesión, ejercicio, número de serie):
 *    escribir de nuevo en la misma serie la actualiza, no la duplica.
 *    En ejercicios unilaterales también guarda reps_left (lado izquierdo)
 *    y marca la serie como unilateral (is_unilateral) para no mezclar historiales.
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
  /** Solo unilaterales: lado izquierdo (`reps` es el derecho). */
  repsLeft?: number | null;
  /** Cómo hiciste la serie: true = a una mano/pierna. Separa el historial por modo. */
  unilateral?: boolean;
  completed: boolean;
  /**
   * Hora real en que tocaste ✓ (ISO). La manda el cliente para que una serie
   * guardada sin señal y sincronizada después conserve su hora original.
   */
  completedAt?: string | null;
}

export async function saveSet(input: SaveSetInput) {
  const { date, routineDayId, exerciseId, setNumber, completed } = input;
  if (!isISODate(date)) throw new Error("Fecha inválida");
  if (!UUID_RE.test(routineDayId) || !UUID_RE.test(exerciseId)) throw new Error("Id inválido");
  if (!Number.isInteger(setNumber) || setNumber < 1 || setNumber > 10) throw new Error("Serie inválida");
  const weightKg = clean(input.weightKg, 999, 0.25);
  const reps = clean(input.reps, 200, 1);
  const repsLeft = clean(input.repsLeft ?? null, 200, 1);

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
      reps_left: repsLeft,
      is_unilateral: input.unilateral === true || repsLeft !== null,
      completed_at: completed ? completedAtOrNow(input.completedAt) : null,
    },
    { onConflict: "session_id,exercise_id,set_number" },
  );
  if (error) throw error;
  refresh();
}

/** Acepta la hora del cliente si es válida y no está en el futuro ni es de hace más de 7 días. */
function completedAtOrNow(value: string | null | undefined): string {
  const now = Date.now();
  const t = value ? Date.parse(value) : NaN;
  return Number.isFinite(t) && t <= now + 60_000 && t >= now - 7 * 86_400_000
    ? new Date(t).toISOString()
    : new Date(now).toISOString();
}

/** null o número dentro de rango, redondeado al paso (0.25 kg, 1 rep). */
function clean(n: number | null, max: number, step: number): number | null {
  if (n === null || !Number.isFinite(n) || n < 0) return null;
  return Math.min(max, Math.round(n / step) * step);
}

/**
 * Interruptor Normal / Unilateral desde la tarjeta del ejercicio.
 * Cambia el ejercicio en tu rutina (routine_exercises), así queda
 * recordado para la próxima vez que hagas ese día.
 */
export async function setUnilateral(routineExerciseId: string, isUnilateral: boolean) {
  if (!UUID_RE.test(routineExerciseId)) throw new Error("Id inválido");
  const supabase = await createClient();
  const { error } = await supabase
    .from("routine_exercises")
    .update({ is_unilateral: isUnilateral === true })
    .eq("id", routineExerciseId);
  if (error) throw error;
  refresh();
}

/**
 * Elige el gimnasio desde Rutina. Cambia el de la sesión de esa fecha y, si
 * estás en hoy (o esa fecha aún no tiene sesión), también tu gimnasio actual.
 */
export async function chooseGym(date: string, gymId: string) {
  if (!isISODate(date)) throw new Error("Fecha inválida");
  if (!UUID_RE.test(gymId)) throw new Error("Id inválido");
  const supabase = await createClient();

  const { data: updated, error } = await supabase
    .from("workout_sessions")
    .update({ gym_id: gymId })
    .eq("session_date", date)
    .select("id");
  if (error) throw error;

  if (date === todayISO() || updated.length === 0) {
    const { error: cError } = await supabase.rpc("set_current_gym", { p_gym_id: gymId });
    if (cError) throw cError;
  }
  refresh();
}

/** Agrega un gimnasio (o reutiliza el que ya tiene ese nombre) y lo elige. */
export async function addGym(date: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
  if (!name) return;
  const supabase = await createClient();

  const { data: gyms, error } = await supabase.from("gyms").select("id, name");
  if (error) throw error;
  let id = gyms.find((g) => g.name.toLowerCase() === name.toLowerCase())?.id as string | undefined;
  if (!id) {
    const { data, error: iError } = await supabase.from("gyms").insert({ name }).select("id").single();
    if (iError) throw iError;
    id = data.id as string;
  }
  await chooseGym(date, id);
}
