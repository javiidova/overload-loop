"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { addDays, formatLong } from "@/lib/dates";
import type { ISODate } from "@/types/domain";
import { Icon } from "@/components/ui/Icon";
import { MiniCalendar } from "@/components/layout/MiniCalendar";

/**
 * Selector global de fecha. La fecha vive en la URL (?date=...), no en un
 * estado global: así funciona el botón "atrás" y el servidor sabe qué cargar.
 * Es Client Component porque reacciona a clics y cambia la URL.
 * Flechas = un día; tocar el centro abre un mini calendario para saltar lejos.
 */
export function DatePicker({ date, today }: { date: ISODate; today: ISODate }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const go = (d: ISODate) => {
    setOpen(false);
    router.push(d === today ? pathname : `${pathname}?date=${d}`);
  };

  // Cerrar al tocar fuera o con Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const isToday = date === today;
  const arrow =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/5 active:scale-95";

  return (
    <div className="flex items-center gap-1 rounded-2xl border border-white/[0.06] bg-slate-900/70 p-1.5">
      <button type="button" onClick={() => go(addDays(date, -1))} aria-label="Día anterior" className={arrow}>
        <Icon name="chevronLeft" />
      </button>

      <div ref={box} className="relative flex-1">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="flex w-full flex-col items-center rounded-xl py-1 transition hover:bg-white/5"
        >
          <span className="flex items-center gap-1.5 text-sm font-semibold capitalize text-white">
            <Icon name="calendar" size={14} className="text-indigo-300" />
            {isToday ? "Hoy" : formatLong(date)}
          </span>
          <span className="text-[11px] capitalize text-slate-400">{isToday ? formatLong(date) : "Toca para elegir"}</span>
        </button>
        {open && (
          <div role="dialog" aria-label="Elegir fecha" className="absolute left-1/2 top-full z-30 mt-2 -translate-x-1/2">
            <MiniCalendar selected={date} today={today} onPick={go} />
          </div>
        )}
      </div>

      {isToday ? (
        <button type="button" onClick={() => go(addDays(date, 1))} aria-label="Día siguiente" className={arrow}>
          <Icon name="chevronRight" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => go(today)}
          className="h-11 shrink-0 rounded-xl bg-indigo-500 px-4 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 active:scale-95"
        >
          Hoy
        </button>
      )}
    </div>
  );
}
