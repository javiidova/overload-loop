"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isISODate, todayISO } from "@/lib/dates";

/**
 * Server Actions de "Peso y objetivo".
 *  - saveProfile: altura, edad, sexo, actividad y objetivo (una fila por usuario).
 *  - saveWeight: tu peso de un día (si ya pusiste uno ese día, se corrige).
 *  - applyGoal: usa una recomendación como tu meta diaria desde hoy
 *    (misma regla que "Mi plan": las metas viejas no se tocan).
 */

const SEX = ["male", "female"] as const;
const ACTIVITY = ["sedentary", "light", "moderate", "active", "very_active"] as const;
const GOALS = ["maintain", "bulk", "cut"] as const;

function num(v: FormDataEntryValue | null, min: number, max: number): number | null {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
}

function oneOf<T extends string>(v: FormDataEntryValue | null, list: readonly T[]): T | null {
  return list.includes(v as T) ? (v as T) : null;
}

export async function saveProfile(formData: FormData) {
  const height_cm = num(formData.get("height_cm"), 100, 250);
  const age = num(formData.get("age"), 12, 100);
  const sex = oneOf(formData.get("sex"), SEX);
  const activity = oneOf(formData.get("activity"), ACTIVITY);
  const goal = oneOf(formData.get("goal"), GOALS);
  if (height_cm === null || age === null || !sex || !activity || !goal) throw new Error("Datos inválidos");

  const supabase = await createClient();
  const birth_year = Number(todayISO().slice(0, 4)) - Math.round(age);
  const { error } = await supabase
    .from("body_profiles")
    .upsert({ height_cm, birth_year, sex, activity, goal, updated_at: new Date().toISOString() });
  if (error) throw error;
  refresh();
}

export async function saveWeight(formData: FormData) {
  const weight_kg = num(formData.get("weight_kg"), 25, 300);
  const date = String(formData.get("date") ?? "");
  if (weight_kg === null || !isISODate(date)) throw new Error("Peso inválido");

  const supabase = await createClient();
  if (date > todayISO()) throw new Error("La fecha no puede ser futura");
  const { error } = await supabase
    .from("body_weights")
    .upsert({ log_date: date, weight_kg }, { onConflict: "user_id,log_date" });
  if (error) throw error;
  refresh();
}

export async function deleteWeight(date: string) {
  if (!isISODate(date)) throw new Error("Fecha inválida");
  const supabase = await createClient();
  const { error } = await supabase.from("body_weights").delete().eq("log_date", date);
  if (error) throw error;
  refresh();
}

export async function applyGoal(formData: FormData) {
  const kcal = num(formData.get("kcal"), 800, 8000);
  const protein_g = num(formData.get("protein_g"), 0, 1000);
  const carbs_g = num(formData.get("carbs_g"), 0, 2000);
  const fat_g = num(formData.get("fat_g"), 0, 1000);
  if (kcal === null || protein_g === null || carbs_g === null || fat_g === null) throw new Error("Meta inválida");

  const supabase = await createClient();
  const { error } = await supabase
    .from("user_goals")
    .upsert({ valid_from: todayISO(), kcal, protein_g, carbs_g, fat_g }, { onConflict: "user_id,valid_from" });
  if (error) throw error;
  refresh();
}
