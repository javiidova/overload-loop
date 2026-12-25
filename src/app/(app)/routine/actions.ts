"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * Server Actions del editor de rutina.
 *
 * Tu historial NO depende de la rutina: cada serie guarda el ejercicio del
 * CATÁLOGO (exercises), no la fila de routine_exercises. Por eso puedes quitar,
 * reordenar o cambiar series/reps sin perder ni una marca ni el Ghost Mode.
 */

const UUID_RE = /^[0-9a-f-]{36}$/i;

function uuid(v: FormDataEntryValue | string | null): string {
  const s = String(v ?? "");
  if (!UUID_RE.test(s)) throw new Error("Id inválido");
  return s;
}

function int(v: FormDataEntryValue | null, min: number, max: number): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || n < min || n > max) throw new Error("Número fuera de rango");
  return n;
}

/** Salto de peso opcional: vacío = automático (null); si no, 0.25–50 kg en pasos de 0.25. */
function step(v: FormDataEntryValue | null): number | null {
  const raw = String(v ?? "").trim().replace(",", ".");
  if (raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0 || n > 50) throw new Error("El salto de peso debe estar entre 0.25 y 50 kg");
  return Math.max(0.25, Math.round(n * 4) / 4);
}

/** Renombra un día o lo marca como descanso u opcional. */
export async function saveDay(formData: FormData) {
  const id = uuid(formData.get("id"));
  const name = String(formData.get("name") ?? "").trim().slice(0, 40).toUpperCase();
  const is_rest = formData.get("is_rest") === "on";
  const is_optional = !is_rest && formData.get("is_optional") === "on";
  if (!name) throw new Error("Nombre inválido");

  const supabase = await createClient();
  const { error } = await supabase.from("routine_days").update({ name, is_rest, is_optional }).eq("id", id);
  if (error) throw error;
  refresh();
}

/** Cambia series, rango de reps y descanso de un ejercicio del día. */
export async function saveRoutineExercise(formData: FormData) {
  const id = uuid(formData.get("id"));
  const sets = int(formData.get("sets"), 1, 10);
  const min_reps = int(formData.get("min_reps"), 1, 100);
  const max_reps = int(formData.get("max_reps"), 1, 100);
  const rest_seconds = int(formData.get("rest_seconds"), 0, 900);
  if (max_reps < min_reps) throw new Error("El máximo de reps debe ser mayor o igual al mínimo");
  const is_unilateral = formData.get("is_unilateral") === "on";
  const exerciseId = uuid(formData.get("exercise_id"));
  const weight_step = step(formData.get("weight_step"));
  const per_gym = formData.get("per_gym") === "on";

  const supabase = await createClient();
  const { error } = await supabase
    .from("routine_exercises")
    .update({ sets, min_reps, max_reps, rest_seconds, is_unilateral })
    .eq("id", id);
  if (error) throw error;
  // El salto y "depende del gimnasio" son del catálogo: valen en todos los días donde la uses.
  const { error: exError } = await supabase.from("exercises").update({ weight_step, per_gym }).eq("id", exerciseId);
  if (exError) throw exError;
  refresh();
}

/**
 * Añade un ejercicio a un día. Si el nombre ya existe en tu catálogo se
 * reutiliza (y con él su historial); si no, se crea.
 */
export async function addRoutineExercise(formData: FormData) {
  const dayId = uuid(formData.get("day_id"));
  const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ").slice(0, 80);
  const sets = int(formData.get("sets"), 1, 10);
  const min_reps = int(formData.get("min_reps"), 1, 100);
  const max_reps = int(formData.get("max_reps"), 1, 100);
  const is_unilateral = formData.get("is_unilateral") === "on";
  const per_gym = formData.get("per_gym") === "on";
  if (!name) throw new Error("Escribe el nombre del ejercicio");
  if (max_reps < min_reps) throw new Error("El máximo de reps debe ser mayor o igual al mínimo");

  const supabase = await createClient();

  // Busca sin importar mayúsculas para no duplicar "prensa" y "Prensa".
  const pattern = name.replace(/[%_\\]/g, "\\$&"); // % y _ son comodines en ILIKE
  const { data: found } = await supabase.from("exercises").select("id").ilike("name", pattern).limit(1).maybeSingle();
  let exerciseId = found?.id as string | undefined;
  if (!exerciseId) {
    const { data, error } = await supabase.from("exercises").insert({ name, per_gym }).select("id").single();
    if (error) throw error;
    exerciseId = data.id;
  }

  // Ya está en este día: no lo duplicamos (unique routine_day_id + exercise_id).
  const { data: existing } = await supabase
    .from("routine_exercises")
    .select("id")
    .eq("routine_day_id", dayId)
    .eq("exercise_id", exerciseId)
    .maybeSingle();
  if (existing) return;

  const { count } = await supabase
    .from("routine_exercises")
    .select("id", { count: "exact", head: true })
    .eq("routine_day_id", dayId);

  const { error } = await supabase.from("routine_exercises").insert({
    routine_day_id: dayId,
    exercise_id: exerciseId,
    position: count ?? 0,
    sets,
    min_reps,
    max_reps,
    is_unilateral,
  });
  if (error) throw error;

  // Si el día era de descanso y le añades ejercicios, deja de serlo.
  await supabase.from("routine_days").update({ is_rest: false }).eq("id", dayId);
  refresh();
}

/** Sube o baja un ejercicio en el orden del día. */
export async function moveRoutineExercise(id: string, direction: "up" | "down") {
  uuid(id);
  const supabase = await createClient();

  const { data: row, error } = await supabase
    .from("routine_exercises")
    .select("routine_day_id")
    .eq("id", id)
    .single();
  if (error) throw error;

  const { data: list, error: lError } = await supabase
    .from("routine_exercises")
    .select("id, position")
    .eq("routine_day_id", row.routine_day_id)
    .order("position");
  if (lError) throw lError;

  const ids = list.map((r) => r.id as string);
  const i = ids.indexOf(id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];

  // Reescribe posiciones 0..n-1 (también arregla huecos si los hubiera).
  await Promise.all(
    ids.map((rid, position) => supabase.from("routine_exercises").update({ position }).eq("id", rid)),
  );
  refresh();
}

/** Quita un ejercicio del día. Su historial queda intacto en el catálogo. */
export async function removeRoutineExercise(id: string) {
  uuid(id);
  const supabase = await createClient();
  const { error } = await supabase.from("routine_exercises").delete().eq("id", id);
  if (error) throw error;
  refresh();
}
