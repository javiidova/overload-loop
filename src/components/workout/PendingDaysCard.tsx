import Link from "next/link";
import type { ISODate, PendingDay } from "@/types/domain";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";

/**
 * Aviso de días pendientes: la vida real no sigue la rutina al pie de la letra.
 * Si te saltaste un día esta semana, te ofrece hacerlo hoy (aunque hoy sea descanso).
 * Solo enlaza a /workout?date=HOY&day=N: la sesión se guarda en la fecha real
 * en la que entrenas, apuntando al día de rutina que recuperas.
 */
export function PendingDaysCard({ date, pending }: { date: ISODate; pending: PendingDay[] }) {
  if (pending.length === 0) return null;
  const [first, ...rest] = pending;

  return (
    <Card className="border-amber-400/20 bg-amber-400/5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
          <Icon name="history" size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white">
            Te quedó pendiente D{first.day_number} {first.name}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            Tocaba el {weekday(first.date)}. Puedes recuperarlo hoy.
            {rest.length > 0 && ` También: ${rest.map((d) => `D${d.day_number} ${d.name}`).join(", ")}.`}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {pending.map((d, i) => (
              <Link
                key={d.day_number}
                href={`/workout?date=${date}&day=${d.day_number}`}
                className={
                  i === 0
                    ? "inline-flex min-h-10 items-center rounded-xl bg-amber-400 px-3 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                    : "inline-flex min-h-10 items-center rounded-xl border border-white/10 px-3 text-xs font-semibold text-slate-200 hover:bg-white/5"
                }
              >
                {i === 0 ? `Hacer D${d.day_number} hoy` : `Hacer D${d.day_number}`}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

function weekday(date: ISODate): string {
  return new Intl.DateTimeFormat("es-PE", { weekday: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}
