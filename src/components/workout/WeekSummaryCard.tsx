import type { WeekSummary } from "@/types/domain";
import { encouragement } from "@/lib/insights";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";

/** Resumen de constancia de la semana (lunes a domingo de la fecha elegida). */
export function WeekSummaryCard({ week }: { week: WeekSummary }) {
  return (
    <Card className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-bold text-slate-200">Esta semana</h2>
        <span className="text-[11px] text-slate-500">lun – dom</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stat
          label="Entrenos"
          value={`${week.workouts_done}/${week.workouts_planned}`}
          pct={(week.workouts_done / Math.max(1, week.workouts_planned)) * 100}
          color="bg-indigo-400"
        />
        <Stat label="Días con macros" value={`${week.food_days}/7`} pct={(week.food_days / 7) * 100} color="bg-amber-400" />
      </div>

      <p className="text-xs text-slate-300">{encouragement(week)}</p>
    </Card>
  );
}

function Stat({ label, value, pct, color }: { label: string; value: string; pct: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] text-slate-400">{label}</span>
        <span className="text-sm font-bold text-slate-100">{value}</span>
      </div>
      <ProgressBar percent={Math.min(100, pct)} colorClass={color} label={label} />
    </div>
  );
}
