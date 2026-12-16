"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Crea o cambia la contraseña de TU usuario (el de la sesión actual).
 * Supabase la guarda cifrada (hash); ni tú ni la app pueden leerla después.
 */
export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 8) redirect("/account?error=corta");
  if (password !== confirm) redirect("/account?error=distintas");

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect(`/account?error=${encodeURIComponent(error.message)}`);

  redirect("/account?ok=1");
}
