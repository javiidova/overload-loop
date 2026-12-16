"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { NAV_ITEMS, isActive } from "@/components/layout/nav";


/**
 * Barra inferior fija (solo celular): la navegación queda al alcance del pulgar.
 * En escritorio (md: en adelante) se oculta y aparece SideNav.
 * La pestaña activa lleva una "píldora" detrás del ícono (patrón de Material 3).
 * "Mi plan" y "Editar rutina" marcan su pestaña madre como activa.
 */
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-40 md:hidden border-t border-white/[0.06] bg-slate-950/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-4">
        {NAV_ITEMS.map((tab) => {
          const active = isActive(pathname, tab.match);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className="group flex flex-col items-center justify-center gap-1"
            >
              <span
                className={`flex h-7 w-14 items-center justify-center rounded-full transition ${
                  active ? "bg-indigo-500/20 text-indigo-300" : "text-slate-500 group-active:bg-white/5"
                }`}
              >
                <Icon name={tab.icon} size={20} />
              </span>
              <span className={`text-[11px] ${active ? "font-semibold text-slate-100" : "text-slate-500"}`}>
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
