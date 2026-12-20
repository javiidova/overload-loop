import type { FoodLog, ISODate } from "@/types/domain";
import { deleteFoodLog } from "@/app/(app)/nutrition/actions";
import { fmt } from "@/lib/macros";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";

/** Historial de lo consumido en la fecha, con botón para borrar cada registro. */
export function ConsumedList({ date, logs }: { date: ISODate; logs: FoodLog[] }) {
  return (
    <Card>
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white">Consumido este día</h2>
        <span className="text-xs text-slate-500">{logs.length} registros</span>
      </div>
      {logs.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <Icon name="utensils" size={28} className="text-slate-700" />
          <p className="text-xs text-slate-500">Todavía no registras nada. Marca tus comidas arriba.</p>
        </div>
      ) : (
        <ul className="divide-y divide-white/[0.04]">
          {logs.map((log) => (
            <li key={log.id} className="flex items-center gap-2 py-2">
              <div className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-sm text-slate-200">
                  <span className="truncate">{log.name}</span>
                  {log.source === "custom" && (
                    <span className="shrink-0 rounded-md bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300">
                      extra
                    </span>
                  )}
                </span>
                <span className="text-[11px] text-slate-500">
                  {fmt(log.kcal)} kcal · {fmt(log.protein_g)} P · {fmt(log.carbs_g)} C · {fmt(log.fat_g)} G
                </span>
              </div>
              {/* .bind() fija los argumentos: el form solo dispara la acción. */}
              <form action={deleteFoodLog.bind(null, date, log.id)}>
                <button
                  type="submit"
                  aria-label={`Borrar ${log.name}`}
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300"
                >
                  <Icon name="trash" size={18} />
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
