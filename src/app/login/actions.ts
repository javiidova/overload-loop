"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Server Action: se ejecuta en el servidor cuando envías el formulario de /login.
 * Pide a Supabase que mande un "magic link" (enlace de un solo uso) a tu correo.
 */
export async function sendMagicLink(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    redirect("/login?error=email");
  }

  // El origen real (localhost, preview o producción) para volver al lugar correcto.
  const origin = (await headers()).get("origin") ?? "http://localhost:3000";

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/login?sent=1");
}

/**
 * Login con correo + contraseña. La contraseña se crea una vez en /account
 * (después de entrar con el enlace). La sesión queda en una cookie que se
 * renueva sola, así que no te la vuelve a pedir en ese navegador.
 */
export async function signInWithPassword(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!/^\S+@\S+\.\S+$/.test(email) || !password) {
    redirect("/login?error=credenciales");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Mensaje genérico a propósito: no revelamos si el correo existe o no.
    redirect("/login?error=credenciales");
  }

  redirect("/");
}

/** Cierra la sesión y vuelve a /login. */
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
