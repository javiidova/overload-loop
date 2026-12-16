import type { ProgressPoint } from "@/types/domain";
import { kg } from "@/lib/progression";
import { formatShort } from "@/lib/dates";

/** Vista de tabla del mismo historial: los datos exactos, más recientes primero. */
export function ProgressTable({ points }: { points: ProgressPoint[] }) {
  const rows = [...points].reverse().slice(0, 12);
  return (
    <table className="w-full text-left text-xs">
      <caption className="mb-2 text-left text-[11px] text-slate-500">Últimas sesiones</caption>
      <thead className="text-[10px] uppercase tracking-wide text-slate-500">
        <tr>
          <th className="pb-1 font-semibold">Fecha</th>
          <th className="pb-1 font-semibold">Mejor serie</th>
          <th className="pb-1 text-right font-semibold">1RM</th>
          <th className="pb-1 text-right font-semibold">Volumen</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-800/70">
        {rows.map((p) => (
          <tr key={p.date} className="text-slate-300">
            <td className="py-2">{formatShort(p.date)}</td>
            <td className="py-2 font-semibold text-slate-100">
              {kg(p.top_weight)}kg × {p.top_reps}
            </td>
            <td className="py-2 text-right tabular-nums">{kg(p.e1rm)}</td>
            <td className="py-2 text-right tabular-nums">{Math.round(p.volume)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
