import type { SupabaseClient } from "@supabase/supabase-js";
import type { BodyProfile, BodyWeight } from "@/types/domain";

/** Lecturas de "Peso y objetivo". El RLS garantiza que solo vuelven TUS filas. */

export async function getBodyProfile(supabase: SupabaseClient): Promise<BodyProfile | null> {
  const { data, error } = await supabase
    .from("body_profiles")
    .select("height_cm, birth_year, sex, activity, goal")
    .maybeSingle();
  if (error) throw error;
  return data ? { ...data, height_cm: Number(data.height_cm) } : null;
}

/** Tu historial de peso, del más antiguo al más reciente. */
export async function getBodyWeights(supabase: SupabaseClient): Promise<BodyWeight[]> {
  const { data, error } = await supabase.from("body_weights").select("log_date, weight_kg").order("log_date");
  if (error) throw error;
  return (data ?? []).map((w) => ({ log_date: w.log_date, weight_kg: Number(w.weight_kg) }));
}
