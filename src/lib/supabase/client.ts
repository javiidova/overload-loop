import { createBrowserClient } from "@supabase/ssr";

/**
 * Cliente de Supabase para el NAVEGADOR.
 * Úsalo solo dentro de Client Components ("use client"), por ejemplo
 * para el temporizador o actualizaciones optimistas de la rutina.
 * Lee la sesión desde las cookies que dejó el servidor.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
