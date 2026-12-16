import { Suspense, type ReactNode } from "react";
import { sendMagicLink, signInWithPassword } from "./actions";
import { Logo } from "@/components/layout/Logo";
import { Icon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { inputCls, primaryBtn, secondaryBtn } from "@/components/ui/styles";

/**
 * Página pública de login. Server Component: los <form> llaman directo a las
 * Server Actions; el único JavaScript es el del botón con estado (SubmitButton).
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
    <main className="relative flex min-h-full flex-1 flex-col items-center justify-center px-5 py-10 text-slate-100">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.25),transparent_60%)]"
        aria-hidden
      />
      <div className="w-full max-w-sm space-y-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <Logo size={64} />
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight text-white">Overload</h1>
            <p className="text-sm text-slate-400">La constancia es la base de todo progreso.</p>
          </div>
        </div>

        <div className="rounded-3xl border border-white/[0.08] bg-slate-900/70 p-6 shadow-2xl shadow-black/40 backdrop-blur">
          <Suspense fallback={<LoginForms />}>
            <LoginBody searchParams={searchParams} />
          </Suspense>
        </div>

        <ul className="grid grid-cols-3 gap-2 text-center text-[11px] text-slate-500">
          <li className="flex flex-col items-center gap-1">
            <Icon name="dumbbell" size={18} className="text-indigo-300" /> Sobrecarga
          </li>
          <li className="flex flex-col items-center gap-1">
            <Icon name="utensils" size={18} className="text-amber-300" /> Macros
          </li>
          <li className="flex flex-col items-center gap-1">
            <Icon name="calendar" size={18} className="text-emerald-300" /> Constancia
          </li>
        </ul>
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
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300">
          <Icon name="mail" size={24} />
        </span>
        <p className="text-sm text-slate-300">Revisa tu correo y abre el enlace para entrar. Puedes cerrar esta pestaña.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-center text-sm text-rose-300">
          {ERRORS[error] ?? `No se pudo entrar: ${error}`}
        </p>
      )}
      <LoginForms />
    </div>
  );
}

const input = `${inputCls} h-12 pl-11 text-base`;

function Field({ icon, children }: { icon: "mail" | "lock"; children: ReactNode }) {
  return (
    <div className="relative">
      <Icon name={icon} size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
      {children}
    </div>
  );
}

function LoginForms() {
  return (
    <div className="space-y-5">
      {/* autoComplete correcto = el gestor de contraseñas del celular la guarda y la rellena. */}
      <form action={signInWithPassword} className="space-y-3">
        <Field icon="mail">
          <input name="email" type="email" required autoComplete="email" inputMode="email" placeholder="tu@correo.com" aria-label="Correo electrónico" className={input} />
        </Field>
        <Field icon="lock">
          <input name="password" type="password" required autoComplete="current-password" placeholder="Contraseña" aria-label="Contraseña" className={input} />
        </Field>
        <SubmitButton className={`${primaryBtn} h-12 w-full text-base`} pendingText="Entrando…">
          Entrar
        </SubmitButton>
      </form>

      <div className="flex items-center gap-3 text-[11px] text-slate-500">
        <span className="h-px flex-1 bg-white/10" />o<span className="h-px flex-1 bg-white/10" />
      </div>

      {/* Respaldo plegable: no estorba, pero está a mano. */}
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center justify-center gap-1.5 text-center text-xs text-slate-400 group-open:mb-3">
          ¿Primera vez u olvidaste la contraseña? <span className="font-semibold text-indigo-300">Entra con un enlace</span>
        </summary>
        <form action={sendMagicLink} className="space-y-3">
          <Field icon="mail">
            <input name="email" type="email" required autoComplete="email" inputMode="email" placeholder="tu@correo.com" aria-label="Correo para el enlace" className={input} />
          </Field>
          <SubmitButton className={`${secondaryBtn} w-full`} pendingText="Enviando…">
            Enviarme un enlace por correo
          </SubmitButton>
        </form>
      </details>
    </div>
  );
}
