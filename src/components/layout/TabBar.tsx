"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/nutrition", label: "Macros", icon: "🥗" },
  { href: "/workout", label: "Rutina", icon: "⚡" },
  { href: "/progress", label: "Progreso", icon: "📈" },
  { href: "/calendar", label: "Calendario", icon: "📅" },
] as const;

/** Barra inferior fija: la navegación queda al alcance del pulgar. */
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-md grid-cols-4">
        {TABS.map((tab) => {
          const active = pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] ${
                active ? "font-semibold text-indigo-400" : "text-slate-400"
              }`}
            >
              <span className="text-lg" aria-hidden>
                {tab.icon}
              </span>
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
