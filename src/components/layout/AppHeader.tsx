import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { Icon } from "@/components/ui/Icon";
import { iconBtn } from "@/components/ui/styles";
import { Logo } from "@/components/layout/Logo";

/**
 * Cabecera fija: marca, enlace a tu cuenta y botón para cerrar sesión.
 * pt-[env(safe-area-inset-top)]: con la app instalada en iPhone, no queda bajo el notch.
 */
export function AppHeader() {
  return (
    <header className="sticky top-0 z-30 border-b md:hidden border-white/[0.06] bg-slate-950/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
        <Link href="/workout" className="flex items-center gap-2.5">
          <Logo size={30} />
          <span className="text-base font-bold tracking-tight text-white">Overload</span>
        </Link>
        <div className="-mr-2 flex items-center">
          <Link href="/account" aria-label="Tu cuenta" className={iconBtn}>
            <Icon name="user" size={20} />
          </Link>
          <form action={signOut}>
            <button type="submit" aria-label="Cerrar sesión" className={iconBtn}>
              <Icon name="logout" size={20} />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
