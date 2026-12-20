"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/dates";

/**
 * Server Actions de "Mi plan": editar metas, comidas e ingredientes.
 *
 * Reglas para NO romper el historial:
 *  - Metas: nunca se sobrescriben las viejas. Se guarda una versión nueva con
 *    valid_from = hoy; los días pasados siguen midiéndose con su meta de entonces.
 *  - Comidas e ingredientes: "quitar" = is_active = false (borrado suave).
 *    Lo que ya marcaste guarda su copia de macros en food_logs, así que
 *    editar un ingrediente no cambia lo que comiste ayer.
 */

const UUID_RE = /^[0-9a-f-]{36}$/i;

function uuid(v: FormDataEntryValue | null): string | null {
  const s = String(v ?? "");
  return UUID_RE.test(s) ? s : null;
}

function num(v: FormDataEntryValue | null, max: number): number | null {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : null;
}

function text(v: FormDataEntryValue | null, max: number): string | null {
  const s = String(v ?? "").trim().slice(0, max);
  return s.length > 0 ? s : null;
}

/** Nueva versión de la meta diaria, vigente desde hoy. */
export async function saveGoal(formData: FormData) {
  const kcal = num(formData.get("kcal"), 20000);
  const protein_g = num(formData.get("protein_g"), 2000);
  const carbs_g = num(formData.get("carbs_g"), 2000);
  const fat_g = num(formData.get("fat_g"), 1000);
  if (!kcal || protein_g === null || carbs_g === null || fat_g === null) throw new Error("Valores inválidos");

  const supabase = await createClient();
  // Si ya cambiaste la meta hoy, se actualiza esa misma versión (unique user_id + valid_from).
  const { error } = await supabase
    .from("user_goals")
    .upsert({ valid_from: todayISO(), kcal, protein_g, carbs_g, fat_g }, { onConflict: "user_id,valid_from" });
  if (error) throw error;
  refresh();
}

/** Crea o edita un ingrediente. Sin `id` = nuevo, al final de su comida. */
export async function saveMealItem(formData: FormData) {
  const id = uuid(formData.get("id"));
  const meal_id = uuid(formData.get("meal_id"));
  const name = text(formData.get("name"), 80);
  const kcal = num(formData.get("kcal"), 10000);
  const protein_g = num(formData.get("protein_g"), 1000);
  const carbs_g = num(formData.get("carbs_g"), 1000);
  const fat_g = num(formData.get("fat_g"), 1000);
  if (!meal_id || !name || kcal === null || protein_g === null || carbs_g === null || fat_g === null) {
    throw new Error("Datos inválidos");
  }

  const supabase = await createClient();
  if (id) {
    const { error } = await supabase.from("meal_items").update({ name, kcal, protein_g, carbs_g, fat_g }).eq("id", id);
    if (error) throw error;
  } else {
    const { count } = await supabase
      .from("meal_items")
      .select("id", { count: "exact", head: true })
      .eq("meal_id", meal_id);
    const { error } = await supabase
      .from("meal_items")
      .insert({ meal_id, name, kcal, protein_g, carbs_g, fat_g, position: count ?? 0 });
    if (error) throw error;
  }
  refresh();
}

/** Quita un ingrediente del plan (borrado suave). */
export async function archiveMealItem(id: string) {
  if (!UUID_RE.test(id)) throw new Error("Id inválido");
  const supabase = await createClient();
  const { error } = await supabase.from("meal_items").update({ is_active: false }).eq("id", id);
  if (error) throw error;
  refresh();
}

/** Crea o renombra un bloque de comida. */
export async function saveMeal(formData: FormData) {
  const id = uuid(formData.get("id"));
  const name = text(formData.get("name"), 60);
  if (!name) throw new Error("Nombre inválido");

  const supabase = await createClient();
  if (id) {
    const { error } = await supabase.from("meals").update({ name }).eq("id", id);
    if (error) throw error;
  } else {
    const { count } = await supabase.from("meals").select("id", { count: "exact", head: true });
    const { error } = await supabase.from("meals").insert({ name, position: count ?? 0 });
    if (error) throw error;
  }
  refresh();
}

/** Quita un bloque de comida completo (borrado suave). */
export async function archiveMeal(id: string) {
  if (!UUID_RE.test(id)) throw new Error("Id inválido");
  const supabase = await createClient();
  const { error } = await supabase.from("meals").update({ is_active: false }).eq("id", id);
  if (error) throw error;
  refresh();
}
