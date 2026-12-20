import type { BodyWeight, Goal, ISODate } from "@/types/domain";
import { applyGoal, deleteWeight, saveWeight } from "@/app/(app)/body/actions";
import type { Adjustment, WeekAverage } from "@/lib/body";
import { formatShort } from "@/lib/dates";
import { fmt } from "@/lib/macros";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { iconBtn, numCls, primaryBtn, secondaryBtn } from "@/components/ui/styles";
import { WeightChart } from "./WeightChart";

const ADJUST_STYLE: Record<Adjustment["kind"], string> = {
  need_data: "border-white/10 bg-white/5 text-slate-200",
  on_track: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  increase: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  decrease: "border-sky-400/30 bg-sky-400/10 text-sky-200",
};

/**
 * Peso semanal: anotarlo, ver la curva de promedios por semana y
 * la sugerencia de ajuste de calorías (con botón para aplicarla).
 */
export function WeightCard({
  today,
  weights,
  weeks,
  adjust,
  goal,
}: {
  today: ISODate;
  weights: BodyWeight[];
  weeks: WeekAverage[];
  adjust: Adjustment | null;
  goal: Goal | null;
}) {
  const recent = weights.slice(-5).reverse();
  // Ajuste aplicable: mueve kcal y carbos; proteína y grasas se quedan igual.
  const adjusted =
    adjust && adjust.kcal_delta !== 0 && goal && goal.fat_g !== null
      ? {
          kcal: goal.kcal + adjust.kcal_delta,
          protein_g: goal.protein_g,
          carbs_g: Math.max(0, Math.round(goal.carbs_g + adjust.kcal_delta / 4)),
          fat_g: goal.fat_g,
        }
      : null;

  return (
    <Card className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-white">Peso semanal</h2>
        <p className="text-[11px] text-slate-500">Pésate en ayunas, después del baño. 1 a 3 veces por semana basta.</p>
      </div>

      <form action={saveWeight} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
        <input type="date" name="date" defaultValue={today} max={today} required aria-label="Fecha" className={`${numCls} px-2 text-xs`} />
        <input name="weight_kg" inputMode="decimal" required placeholder="kg" aria-label="Peso en kg" className={numCls} />
        <SubmitButton className={primaryBtn} pendingText="…">
          Anotar
        </SubmitButton>
      </form>

      {weeks.length > 0 && <WeightChart weeks={weeks} />}

      {adjust && (
        <div className={`space-y-2 rounded-xl border px-3 py-2 ${ADJUST_STYLE[adjust.kind]}`}>
          <div className="flex gap-2.5">
            <Icon
              name={adjust.kind === "increase" ? "arrowUp" : adjust.kind === "decrease" ? "arrowDown" : adjust.kind === "on_track" ? "check" : "history"}
              size={16}
              className="mt-0.5 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold">{adjust.title}</p>
              <p className="text-[11px] leading-snug opacity-80">{adjust.reason}</p>
            </div>
          </div>
          {adjusted && (
            <form action={applyGoal}>
              {Object.entries(adjusted).map(([k, v]) => (
                <input key={k} type="hidden" name={k} value={v} />
              ))}
              <SubmitButton className={`${secondaryBtn} h-9 w-full text-xs`}>
                Aplicar: {fmt(adjusted.kcal)} kcal desde hoy
              </SubmitButton>
            </form>
          )}
        </div>
      )}

      {recent.length > 0 && (
        <ul className="divide-y divide-white/[0.04] text-sm">
          {recent.map((w) => (
            <li key={w.log_date} className="flex items-center justify-between gap-2 py-0.5">
              <span className="text-slate-400">{formatShort(w.log_date)}</span>
              <span className="ml-auto font-semibold text-slate-100 tabular-nums">{fmt(w.weight_kg)} kg</span>
              <form action={deleteWeight.bind(null, w.log_date)}>
                <button type="submit" aria-label={`Borrar peso del ${formatShort(w.log_date)}`} className={`${iconBtn} h-9 w-9 text-slate-500`}>
                  <Icon name="trash" size={15} />
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
