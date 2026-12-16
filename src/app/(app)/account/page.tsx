import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { updatePassword } from "./actions";
import { Card } from "@/components/ui/Card";

/** Cuenta: ver con qué correo entraste y crear/cambiar tu contraseña. */
export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <Suspense fallback={<Card className="h-72 animate-pulse" />}>
      <AccountView searchParams={searchParams} />
    </Suspense>
  );
}

const ERRORS: Record<string, string> = {
  corta: "Usa al menos 8 caracteres.",
  distintas: "Las dos contraseñas no coinciden.",
};

async function AccountView({ searchParams }: { searchParams: PageProps<"/account">["searchParams"] }) {
  const supabase = await createClient();
  const { ok, error } = await searchParams;
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? data.claims.email : "";

  const input =
    "h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-base text-slate-100 outline-none focus:border-indigo-500";

  return (
    <Card className="space-y-4">
      <div>
        <h1 className="text-sm font-bold text-slate-200">Tu cuenta</h1>
        <p className="text-xs text-slate-400">{email}</p>
      </div>

      {ok === "1" && (
        <p role="status" className="rounded-lg bg-emerald-500/10 p-2 text-sm text-emerald-300">
          Contraseña guardada. La próxima vez entra con tu correo y esta contraseña.
        </p>
      )}
      {typeof error === "string" && (
        <p role="alert" className="rounded-lg bg-rose-500/10 p-2 text-sm text-rose-300">
          {ERRORS[error] ?? error}
        </p>
      )}

      <form action={updatePassword} className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Crear o cambiar contraseña</h2>
        {/* username oculto: ayuda al gestor de contraseñas a asociarla a tu correo. */}
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        <input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="Nueva contraseña" aria-label="Nueva contraseña" className={input} />
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" placeholder="Repítela" aria-label="Repetir contraseña" className={input} />
        <button type="submit" className="h-12 w-full rounded-xl bg-indigo-500 font-semibold text-white active:bg-indigo-400">
          Guardar contraseña
        </button>
      </form>
    </Card>
  );
}
