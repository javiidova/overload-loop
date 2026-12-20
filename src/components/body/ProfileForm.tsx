import type { BodyProfile, GoalType, ISODate } from "@/types/domain";
import { saveProfile } from "@/app/(app)/body/actions";
import { ACTIVITY, GOAL_LABEL, ageFrom } from "@/lib/body";
import { Card } from "@/components/ui/Card";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { inputCls, numCls, primaryBtn } from "@/components/ui/styles";

/**
 * Tu perfil: lo mínimo para estimar calorías. Se guarda el año de nacimiento
 * (no la edad) para que la edad se actualice sola cada año.
 */
export function ProfileForm({ profile, today }: { profile: BodyProfile | null; today: ISODate }) {
  return (
    <Card className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-white">Tu perfil</h2>
        <p className="text-[11px] text-slate-500">Con esto se estiman tus calorías. Puedes cambiarlo cuando quieras.</p>
      </div>
      <form action={saveProfile} className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <label className="space-y-1">
            <span className="block text-center text-[10px] text-slate-400">Altura cm</span>
            <input name="height_cm" inputMode="decimal" required defaultValue={profile?.height_cm ?? ""} placeholder="175" className={numCls} />
          </label>
          <label className="space-y-1">
            <span className="block text-center text-[10px] text-slate-400">Edad</span>
            <input
              name="age"
              inputMode="numeric"
              required
              defaultValue={profile ? ageFrom(profile.birth_year, today) : ""}
              placeholder="24"
              className={numCls}
            />
          </label>
          <label className="space-y-1">
            <span className="block text-center text-[10px] text-slate-400">Sexo</span>
            <select name="sex" defaultValue={profile?.sex ?? "male"} className={`${inputCls} px-2`}>
              <option value="male">Hombre</option>
              <option value="female">Mujer</option>
            </select>
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-400">Actividad</span>
          <select name="activity" defaultValue={profile?.activity ?? "moderate"} className={inputCls}>
            {Object.entries(ACTIVITY).map(([value, a]) => (
              <option key={value} value={value}>
                {a.label}: {a.hint}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="space-y-1">
          <legend className="text-xs font-medium text-slate-400">Objetivo</legend>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-slate-950/60 p-1">
            {(Object.keys(GOAL_LABEL) as GoalType[]).map((g) => (
              <label key={g} className="cursor-pointer">
                <input type="radio" name="goal" value={g} defaultChecked={(profile?.goal ?? "bulk") === g} className="peer sr-only" />
                <span className="flex min-h-10 items-center justify-center rounded-lg text-xs font-semibold text-slate-400 transition peer-checked:bg-indigo-500 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-400">
                  {GOAL_LABEL[g]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <SubmitButton className={`${primaryBtn} w-full`}>Guardar perfil</SubmitButton>
      </form>
    </Card>
  );
}
