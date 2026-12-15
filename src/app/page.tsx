import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./login/actions";

/**
 * Página de inicio (privada). Si llegaste aquí, src/proxy.ts ya confirmó
 * que hay sesión. Es temporal: en el Paso 3 la reemplaza el módulo de Nutrición.
 *
 * El "cascarón" (título, tarjeta) es estático y se muestra al instante.
 * Lo que depende del usuario va dentro de <Suspense> y llega en streaming.
 */
export default function Home() {
  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-slate-950 px-4 text-slate-100">
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center shadow-lg">
        <h1 className="text-2xl font-black tracking-tight">Overload</h1>
        <Suspense fallback={<p className="h-5 animate-pulse rounded bg-slate-800" />}>
          <CurrentUser />
        </Suspense>
        <form action={signOut}>
          <button
            type="submit"
            className="h-12 w-full rounded-xl border border-slate-700 font-semibold text-slate-300 transition hover:bg-slate-800"
          >
            Cerrar sesión
          </button>
        </form>
      </div>
    </main>
  );
}

/** Lee la sesión (cookies) en el servidor: por eso vive dentro de <Suspense>. */
async function CurrentUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims?.email as string | undefined;

  return (
    <p className="text-sm text-slate-400">
      Sesión iniciada como <span className="font-semibold text-indigo-300">{email}</span>
    </p>
  );
}
