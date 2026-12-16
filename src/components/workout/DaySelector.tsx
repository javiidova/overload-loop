import Link from "next/link";
import type { ISODate, RoutineDay } from "@/types/domain";

/**
 * Fila de chips D1…D7. Es un Server Component con <Link>: elegir un día solo
 * cambia la URL (?day=N) y el servidor pinta ese día. Sin estado en el cliente.
 */
export function DaySelector({
  date,
  days,
  activeId,
}: {
  date: ISODate;
  days: Pick<RoutineDay, "id" | "day_number" | "name" | "is_rest">[];
  activeId: string | null;
}) {
  return (
    <nav aria-label="Día de rutina" className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-7 md:gap-2 lg:grid-cols-4 md:overflow-visible md:px-0">
      {days.map((d) => {
        const active = d.id === activeId;
        return (
          <Link
            key={d.id}
            href={`/workout?date=${date}&day=${d.day_number}`}
            replace
            scroll={false}
            aria-current={active ? "true" : undefined}
            className={`flex min-h-12 min-w-16 shrink-0 snap-start flex-col items-center justify-center rounded-xl border px-3 transition active:scale-95 ${
              active
                ? "border-indigo-400 bg-indigo-500 text-white shadow-lg shadow-indigo-500/25"
                : d.is_rest
                  ? "border-white/[0.04] bg-slate-900/40 text-slate-500"
                  : "border-white/[0.08] bg-slate-900/70 text-slate-300"
            }`}
          >
            <span className="text-[10px] font-medium opacity-70">D{d.day_number}</span>
            <span className="text-xs font-semibold">{d.is_rest ? "Descanso" : d.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
