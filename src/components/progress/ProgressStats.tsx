import type { ProgressPoint } from "@/types/domain";
import { kg } from "@/lib/progression";

/** Tres números clave arriba del gráfico (la cifra importa más que la línea). */
export function ProgressStats({ points }: { points: ProgressPoint[] }) {
  const best = points.reduce((a, b) => (b.top_weight > a.top_weight ? b : a));
  const bestE1rm = Math.max(...points.map((p) => p.e1rm));
  const change = points[points.length - 1].top_weight - points[0].top_weight;

  const tiles = [
    { label: "Récord", value: `${kg(best.top_weight)}kg`, hint: `× ${best.top_reps}` },
    { label: "1RM est.", value: `${kg(bestE1rm)}kg`, hint: "Epley" },
    {
      label: "Desde el inicio",
      value: `${change > 0 ? "+" : ""}${kg(change)}kg`,
      hint: `${points.length} sesiones`,
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-2xl border border-white/[0.06] bg-slate-900/70 p-3 text-center">
          <span className="block text-[10px] text-slate-400">{t.label}</span>
          <span className="block text-lg font-bold tracking-tight text-white">{t.value}</span>
          <span className="text-[10px] text-slate-500">{t.hint}</span>
        </div>
      ))}
    </div>
  );
}
