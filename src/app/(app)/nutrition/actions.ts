"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isISODate } from "@/lib/dates";

/**
 * Server Actions del módulo de Nutrición: las ÚNICAS funciones que escriben
 * en food_logs. Corren en el servidor, así que nunca confiamos en macros que
 * vengan del navegador: siempre los leemos de meal_items (snapshot).
 * Al terminar, refresh() vuelve a renderizar la página con los datos nuevos.
 */

const UUID_RE = /^[0-9a-f-]{36}$/i;

function assertInput(date: string, id?: string) {
  if (!isISODate(date)) throw new Error("Fecha inválida");
  if (id !== undefined && !UUID_RE.test(id)) throw new Error("Id inválido");
}

/** Marca o desmarca un ingrediente del plan en una fecha. */
export async function toggleMealItem(date: string, itemId: string) {
  assertInput(date, itemId);
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("food_logs")
    .select("id")
    .eq("log_date", date)
    .eq("meal_item_id", itemId)
    .maybeSingle();

  if (existing) {
    await supabase.from("food_logs").delete().eq("id", existing.id);
  } else {
    const { data: item, error } = await supabase
      .from("meal_items")
      .select("id, name, kcal, protein_g, carbs_g, fat_g")
      .eq("id", itemId)
      .single();
    if (error) throw error;
    await supabase.from("food_logs").insert({
      log_date: date,
      source: "plan",
      meal_item_id: item.id,
      name: item.name,
      kcal: item.kcal,
      protein_g: item.protein_g,
      carbs_g: item.carbs_g,
      fat_g: item.fat_g ?? 0,
    });
  }
  refresh();
}

/** Marca la comida completa; si ya estaba completa, la desmarca entera. */
export async function toggleMeal(date: string, mealId: string) {
  assertInput(date, mealId);
  const supabase = await createClient();

  const { data: items, error } = await supabase
    .from("meal_items")
    .select("id, name, kcal, protein_g, carbs_g, fat_g")
    .eq("meal_id", mealId)
    .eq("is_active", true);
  if (error) throw error;
  const ids = items.map((i) => i.id);

  const { data: logged } = await supabase
    .from("food_logs")
    .select("meal_item_id")
    .eq("log_date", date)
    .in("meal_item_id", ids);
  const loggedIds = new Set((logged ?? []).map((l) => l.meal_item_id));

  if (loggedIds.size === ids.length) {
    await supabase.from("food_logs").delete().eq("log_date", date).in("meal_item_id", ids);
  } else {
    const missing = items
      .filter((i) => !loggedIds.has(i.id))
      .map((i) => ({
        log_date: date,
        source: "plan" as const,
        meal_item_id: i.id,
        name: i.name,
        kcal: i.kcal,
        protein_g: i.protein_g,
        carbs_g: i.carbs_g,
        fat_g: i.fat_g ?? 0,
      }));
    await supabase.from("food_logs").insert(missing);
  }
  refresh();
}

/** Añade un alimento escrito a mano. Recibe el FormData del formulario. */
export async function addCustomFood(formData: FormData) {
  const date = String(formData.get("date") ?? "");
  assertInput(date);

  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const num = (key: string) => {
    const n = Number(String(formData.get(key) ?? "0").replace(",", "."));
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
  };
  if (!name) return;

  const supabase = await createClient();
  const { error } = await supabase.from("food_logs").insert({
    log_date: date,
    source: "custom",
    name,
    kcal: num("kcal"),
    protein_g: num("protein_g"),
    carbs_g: num("carbs_g"),
    fat_g: num("fat_g"),
  });
  if (error) throw error;
  refresh();
}

/** Borra un registro del historial del día (del plan o extra). */
export async function deleteFoodLog(date: string, logId: string) {
  assertInput(date, logId);
  const supabase = await createClient();
  await supabase.from("food_logs").delete().eq("id", logId);
  refresh();
}
