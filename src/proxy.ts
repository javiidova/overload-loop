import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Proxy de Next.js (antes llamado "middleware").
 * Corre en el servidor antes de renderizar cada ruta que coincide con `matcher`.
 * Aquí solo delega en updateSession: la lógica vive en lib/ para poder probarla.
 */
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    // Todo excepto archivos estáticos e imágenes: no necesitan sesión.
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw\\.js|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
