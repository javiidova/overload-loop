import Link from "next/link";
import type { DaySummary } from "@/types/domain";
import { formatLong } from "@/lib/dates";
import { MacroDashboard } from "@/components/nutrition/MacroDashboard";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";

/**
 * Resumen del día tocado en el calendario. Reutiliza MacroDashboard del
 * Paso 3 (mismo componente, otros datos) y enlaza a las pantallas de ese día.
 */
export function DaySummaryPanel({ summary }: { summary: DaySummary }) {
  const { date, day, goal, routine } = summary;
  const link = "flex h-11 flex-1 items-center justify-center rounded-xl text-xs font-semibold active:opacity-80";

  return (
    <section className="space-y-3" aria-label={`Resumen del ${formatLong(date)}`}>
      <h2 className="px-1 text-base font-semibold capitalize text-white">{formatLong(date)}</h2>

      {day?.has_food ? (
        <MacroDashboard totals={day.totals} goal={goal} />
      ) : (
        <Card className="text-center text-xs text-slate-400">Sin macros registrados este día.</Card>
      )}

      <Card className="flex items-center gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            day?.has_workout ? "bg-indigo-500/15 text-indigo-300" : "bg-white/5 text-slate-600"
          }`}
        >
          <Icon name="dumbbell" size={20} />
        </span>
        <div className="flex-1">
          <p className="text-sm font-semibold text-slate-200">
            {day?.has_workout
              ? routine
                ? `D${routine.day_number} ${routine.name}`
                : "Entreno registrado"
              : "Sin entreno"}
          </p>
          <p className="text-[11px] text-slate-400">
            {day?.has_workout ? `${day.sets_done} series registradas` : "No hay series este día."}
          </p>
        </div>
      </Card>

      <div className="flex gap-2">
        <Link href={`/nutrition?date=${date}`} className={`${link} bg-amber-400/15 text-amber-300`}>
          Ver macros
        </Link>
        <Link href={`/workout?date=${date}`} className={`${link} bg-indigo-500/20 text-indigo-200`}>
          Ver rutina
        </Link>
      </div>
    </section>
  );
}

