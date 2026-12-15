import { Suspense } from "react";
import { sendMagicLink } from "./actions";

/**
 * Página pública de login. Es un Server Component: no necesita JavaScript
 * en el navegador porque el <form> llama directamente a la Server Action.
 * Los mensajes llegan por la URL (?sent=1 o ?error=...), y como leer la URL
 * depende de cada request, esa parte va dentro de <Suspense>.
 */
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-slate-950 px-4 text-slate-100">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-lg">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-black tracking-tight">Overload</h1>
          <p className="text-sm text-slate-400">La constancia es la base de todo progreso.</p>
        </div>
        <Suspense fallback={<LoginForm />}>
          <LoginBody searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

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
      <LoginForm />
      {error && (
        <p role="alert" className="text-center text-sm text-rose-400">
          {error === "email" ? "Escribe un correo válido." : `No se pudo entrar: ${error}`}
        </p>
      )}
    </>
  );
}

function LoginForm() {
  return (
    <form action={sendMagicLink} className="space-y-3">
      <label htmlFor="email" className="block text-sm font-medium text-slate-300">
        Correo electrónico
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
        inputMode="email"
        placeholder="tu@correo.com"
        className="h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-base outline-none focus:border-indigo-500"
      />
      <button
        type="submit"
        className="h-12 w-full rounded-xl bg-indigo-500 font-semibold text-white transition hover:bg-indigo-400 active:scale-[0.99]"
      >
        Enviarme un enlace mágico
      </button>
    </form>
  );
}
