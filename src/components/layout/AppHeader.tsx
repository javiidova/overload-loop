import Link from "next/link";
import { signOut } from "@/app/login/actions";

/**
 * Cabecera fija: marca, enlace a tu cuenta y botón para cerrar sesión.
 * pt-[env(safe-area-inset-top)]: con la app instalada en iPhone, no queda bajo el notch.
 */
export function AppHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-indigo-500 to-emerald-400 text-xs font-black text-slate-950">
            OV
          </div>
          <span className="text-base font-bold tracking-tight">Overload</span>
        </div>
        <div className="flex items-center">
          <Link href="/account" className="flex min-h-11 items-center px-2 text-xs font-medium text-slate-400 hover:text-slate-200">
            Cuenta
          </Link>
          <form action={signOut}>
            <button type="submit" className="min-h-11 px-2 text-xs font-medium text-slate-400 hover:text-slate-200">
              Salir
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
