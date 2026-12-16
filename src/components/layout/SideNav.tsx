"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/login/actions";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/layout/Logo";
import { NAV_ITEMS, isActive } from "@/components/layout/nav";

/**
 * Menú lateral fijo para escritorio (md: 768px en adelante).
 * En celular está oculto: ahí manda la barra inferior (TabBar).
 */
export function SideNav() {
  const pathname = usePathname();
  const item = (active: boolean) =>
    `flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
      active ? "bg-indigo-500/15 text-white" : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
    }`;

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-white/[0.06] bg-slate-950/80 px-4 py-6 backdrop-blur-xl md:flex">
      <Link href="/workout" className="mb-8 flex items-center gap-3 px-2">
        <Logo size={36} />
        <span className="text-lg font-bold tracking-tight text-white">Overload</span>
      </Link>

      <nav aria-label="Secciones" className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((n) => {
          const active = isActive(pathname, n.match);
          return (
            <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={item(active)}>
              <Icon name={n.icon} size={20} className={active ? "text-indigo-300" : ""} />
              {n.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col gap-1 border-t border-white/[0.06] pt-4">
        <Link href="/account" className={item(isActive(pathname, ["/account"]))}>
          <Icon name="user" size={20} /> Cuenta
        </Link>
        <form action={signOut}>
          <button type="submit" className={`${item(false)} w-full`}>
            <Icon name="logout" size={20} /> Cerrar sesión
          </button>
        </form>
      </div>
    </aside>
  );
}
