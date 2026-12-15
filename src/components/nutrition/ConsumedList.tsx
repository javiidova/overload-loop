import type { FoodLog, ISODate } from "@/types/domain";
import { deleteFoodLog } from "@/app/(app)/nutrition/actions";
import { fmt } from "@/lib/macros";
import { Card } from "@/components/ui/Card";

/** Historial de lo consumido en la fecha, con botón para borrar cada registro. */
export function ConsumedList({ date, logs }: { date: ISODate; logs: FoodLog[] }) {
  return (
    <Card>
      <h2 className="mb-2 text-sm font-bold text-slate-200">Consumido este día</h2>
      {logs.length === 0 ? (
        <p className="py-3 text-center text-xs text-slate-500">Todavía no registras nada.</p>
      ) : (
        <ul className="divide-y divide-slate-800/60">
          {logs.map((log) => (
            <li key={log.id} className="flex items-center gap-2 py-2">
              <div className="flex-1">
                <span className="block text-sm text-slate-200">
                  {log.name}
                  {log.source === "custom" && (
                    <span className="ml-1.5 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] text-indigo-300">extra</span>
                  )}
                </span>
                <span className="text-[11px] text-slate-500">
                  {fmt(log.kcal)} kcal · {fmt(log.protein_g)} g prot · {fmt(log.carbs_g)} g carb
                </span>
              </div>
              {/* .bind() fija los argumentos: el form solo dispara la acción. */}
              <form action={deleteFoodLog.bind(null, date, log.id)}>
                <button
                  type="submit"
                  aria-label={`Borrar ${log.name}`}
                  className="h-11 w-11 rounded-xl text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                >
                  ✕
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
