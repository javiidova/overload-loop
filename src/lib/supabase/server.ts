import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

/**
 * Cliente de Supabase para el SERVIDOR.
 * Úsalo en Server Components, Server Actions y Route Handlers.
 * Se crea uno nuevo en cada request (nunca lo guardes en una variable global):
 * cada request trae las cookies de un usuario distinto.
 */
export async function createClient() {
  // Los datos del usuario nunca se pueden prerenderizar en el build.
  // connection() le dice a Next.js: "todo lo que sigue ocurre en cada request".
  // Sin esto, Supabase usa Date.now() para revisar si el token venció y
  // Next.js 16 lo marca como error ("unstable value Date.now()").
  await connection();
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Un Server Component no puede escribir cookies.
            // No pasa nada: src/proxy.ts ya refresca la sesión en cada request.
          }
        },
      },
    },
  );
}
