import type { BodyProfile, Goal, GoalType } from "@/types/domain";
import { applyGoal } from "@/app/(app)/body/actions";
import { ACTIVITY, GOAL_LABEL, KCAL_STEP, MIN_PER_KG, nextStep, type MacroTarget, type Recommendation } from "@/lib/body";
import { fmt } from "@/lib/macros";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { primaryBtn, secondaryBtn } from "@/components/ui/styles";

const ORDER: GoalType[] = ["maintain", "bulk", "cut"];

/**
 * Recomendación para los 3 objetivos, con el tuyo resaltado.
 * "Usar" guarda la meta completa desde hoy; "Subir de a poco" avanza
 * KCAL_STEP kcal por vez para que el cuerpo (y el estómago) se adapten.
 */
export function RecommendationCard({
  rec,
  profile,
  weightKg,
  current,
}: {
  rec: Recommendation;
  profile: BodyProfile;
  weightKg: number;
  current: Goal | null;
}) {
  const mine = rec.targets[profile.goal];
  const step = nextStep(current, mine);
  const isStep = step.kcal !== mine.kcal;
  const alreadyThere = current !== null && Math.abs(current.kcal - mine.kcal) < 10 && current.fat_g !== null;

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-white">Tu recomendación</h2>
        <p className="text-[11px] leading-snug text-slate-500">
          {fmt(weightKg)} kg · {profile.height_cm} cm · {rec.age} años · {ACTIVITY[profile.activity].label.toLowerCase()}.
          Metabolismo en reposo ≈ {rec.bmr} kcal (Mifflin-St Jeor) × {ACTIVITY[profile.activity].factor} de actividad ={" "}
          <span className="font-semibold text-slate-300">mantenimiento ≈ {rec.tdee} kcal</span>.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {ORDER.map((g) => (
          <TargetTile key={g} t={rec.targets[g]} active={g === profile.goal} />
        ))}
      </div>

      <p className="flex gap-2 rounded-lg bg-slate-950/60 px-2.5 py-2 text-[11px] leading-snug text-slate-400">
        <Icon name="target" size={14} className="mt-0.5 shrink-0 text-slate-500" />
        <span>
          Mínimos en cualquier objetivo: proteína {rec.minimums.protein_g} g ({MIN_PER_KG.protein} g/kg) y grasas{" "}
          {rec.minimums.fat_g} g ({MIN_PER_KG.fat} g/kg). Los carbos cubren el resto de calorías: son tu energía para entrenar.
        </span>
      </p>

      {/* Aplicar como meta diaria */}
      <div className="space-y-2 rounded-xl border border-indigo-400/20 bg-indigo-500/[0.06] p-3">
        <p className="text-xs text-slate-300">
          Tu meta actual:{" "}
          <span className="font-semibold text-white">
            {current ? `${fmt(current.kcal)} kcal · ${fmt(current.protein_g)} P · ${fmt(current.carbs_g)} C · ${current.fat_g === null ? "–" : fmt(current.fat_g)} G` : "sin meta"}
          </span>
        </p>
        {alreadyThere ? (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
            <Icon name="check" size={14} strokeWidth={3} /> Ya estás en tu meta de {GOAL_LABEL[profile.goal].toLowerCase()}.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {isStep && (
              <ApplyForm
                t={step}
                className={`${primaryBtn} w-full`}
                label={`Subir de a poco: ${step.kcal} kcal`}
              />
            )}
            <ApplyForm
              t={mine}
              className={`${isStep ? secondaryBtn : primaryBtn} w-full`}
              label={`Usar ${GOAL_LABEL[profile.goal].toLowerCase()}: ${mine.kcal} kcal`}
            />
          </div>
        )}
        {isStep && !alreadyThere && (
          <p className="text-[11px] leading-snug text-slate-500">
            De a poco = +{KCAL_STEP} kcal por semana hasta llegar a {mine.kcal}. Así el cambio no es brusco y ves cómo responde tu peso.
          </p>
        )}
      </div>

      <p className="text-[10px] leading-snug text-slate-600">
        Es una estimación inicial: el error típico es de ±10 %. La que manda es tu báscula, por eso la app revisa tu peso semanal y te dice si ajustar.
      </p>
    </Card>
  );
}

function TargetTile({ t, active }: { t: MacroTarget; active: boolean }) {
  return (
    <div
      className={`rounded-xl border p-3 ${active ? "border-indigo-400/60 bg-indigo-500/10" : "border-white/[0.06] bg-white/[0.02]"}`}
      aria-current={active ? "true" : undefined}
    >
      <p className={`text-[11px] font-semibold uppercase tracking-wider ${active ? "text-indigo-200" : "text-slate-500"}`}>
        {GOAL_LABEL[t.goal]}
        {active && " · tuyo"}
      </p>
      <p className="mt-0.5 text-xl font-bold text-white tabular-nums">
        {t.kcal}
        <span className="ml-1 text-xs font-medium text-slate-500">kcal</span>
      </p>
      <dl className="mt-1 grid grid-cols-3 gap-1 text-center text-[11px] tabular-nums">
        <Macro label="Prot." value={t.protein_g} />
        <Macro label="Carbos" value={t.carbs_g} />
        <Macro label="Grasas" value={t.fat_g} />
      </dl>
    </div>
  );
}

function Macro({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-slate-950/50 py-1">
      <dt className="text-[10px] text-slate-500">{label}</dt>
      <dd className="font-semibold text-slate-200">{value} g</dd>
    </div>
  );
}

function ApplyForm({ t, className, label }: { t: MacroTarget; className: string; label: string }) {
  return (
    <form action={applyGoal}>
      <input type="hidden" name="kcal" value={t.kcal} />
      <input type="hidden" name="protein_g" value={t.protein_g} />
      <input type="hidden" name="carbs_g" value={t.carbs_g} />
      <input type="hidden" name="fat_g" value={t.fat_g} />
      <SubmitButton className={className}>{label}</SubmitButton>
    </form>
  );
}
