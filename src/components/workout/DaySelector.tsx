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
    <nav aria-label="Día de rutina" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {days.map((d) => {
        const active = d.id === activeId;
        return (
          <Link
            key={d.id}
            href={`/workout?date=${date}&day=${d.day_number}`}
            replace
            scroll={false}
            aria-current={active ? "true" : undefined}
            className={`flex min-h-11 shrink-0 flex-col items-center justify-center rounded-xl border px-3 ${
              active
                ? "border-indigo-400 bg-indigo-500 text-white"
                : d.is_rest
                  ? "border-slate-800 bg-slate-900 text-slate-500"
                  : "border-slate-700 bg-slate-900 text-slate-300"
            }`}
          >
            <span className="text-[10px] font-semibold opacity-80">D{d.day_number}</span>
            <span className="text-[11px] font-bold">{d.is_rest ? "Descanso" : d.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
