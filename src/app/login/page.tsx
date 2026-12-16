import { Suspense } from "react";
import { sendMagicLink, signInWithPassword } from "./actions";

/**
 * Página pública de login. Server Component: los <form> llaman directo a las
 * Server Actions, sin JavaScript propio en el navegador.
 *
 * Dos formas de entrar:
 *  1. Correo + contraseña (la normal, rápida).
 *  2. Enlace por correo (respaldo: primera vez o si olvidaste la contraseña).
 *
 * Los mensajes llegan por la URL (?sent=1 o ?error=...), por eso esa parte
 * va dentro de <Suspense>.
 */
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-slate-950 px-4 text-slate-100">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-lg">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-black tracking-tight">Overload</h1>
          <p className="text-sm text-slate-400">La constancia es la base de todo progreso.</p>
        </div>
        <Suspense fallback={<LoginForms />}>
          <LoginBody searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

const ERRORS: Record<string, string> = {
  credenciales: "Correo o contraseña incorrectos.",
  email: "Escribe un correo válido.",
};

async function LoginBody({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const sent = params.sent === "1";
  const error = typeof params.error === "string" ? params.error : null;

  if (sent) {
    return (
      <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
        Revisa tu correo y abre el enlace para entrar. Puedes cerrar esta pestaña.
      </p>
    );
  }

  return (
    <>
      {error && (
        <p role="alert" className="rounded-lg bg-rose-500/10 p-2 text-center text-sm text-rose-300">
          {ERRORS[error] ?? `No se pudo entrar: ${error}`}
        </p>
      )}
      <LoginForms />
    </>
  );
}

const input =
  "h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-base outline-none focus:border-indigo-500";

function LoginForms() {
  return (
    <div className="space-y-5">
      {/* autoComplete correcto = el gestor de contraseñas del celular la guarda y la rellena. */}
      <form action={signInWithPassword} className="space-y-3">
        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-300">Correo electrónico</span>
          <input name="email" type="email" required autoComplete="email" inputMode="email" placeholder="tu@correo.com" className={input} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-300">Contraseña</span>
          <input name="password" type="password" required autoComplete="current-password" className={input} />
        </label>
        <button
          type="submit"
          className="h-12 w-full rounded-xl bg-indigo-500 font-semibold text-white transition hover:bg-indigo-400 active:scale-[0.99]"
        >
          Entrar
        </button>
      </form>

      {/* Respaldo plegable: no estorba, pero está a mano. */}
      <details className="group rounded-xl border border-slate-800 p-3">
        <summary className="cursor-pointer list-none text-center text-xs text-slate-400 group-open:mb-3">
          ¿Primera vez u olvidaste la contraseña? <span className="text-indigo-300">Entra con un enlace</span>
        </summary>
        <form action={sendMagicLink} className="space-y-3">
          <input name="email" type="email" required autoComplete="email" inputMode="email" placeholder="tu@correo.com" aria-label="Correo para el enlace" className={input} />
          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-slate-800 text-sm font-semibold text-slate-200 hover:bg-slate-700"
          >
            Enviarme un enlace por correo
          </button>
        </form>
      </details>
    </div>
  );
}
