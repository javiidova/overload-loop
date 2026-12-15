import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Route Handler: el enlace del correo termina aquí con un `?code=...`.
 * Cambiamos ese código de un solo uso por una sesión (cookies) y entramos a la app.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}/`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent("El enlace expiró o ya se usó. Pide uno nuevo.")}`);
}
