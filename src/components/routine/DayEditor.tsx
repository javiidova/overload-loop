import type { RoutineDay } from "@/types/domain";
import {
  addRoutineExercise,
  moveRoutineExercise,
  removeRoutineExercise,
  saveDay,
  saveRoutineExercise,
} from "@/app/(app)/routine/actions";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { dangerBtn, iconBtn, inputCls, numCls, primaryBtn, secondaryBtn } from "@/components/ui/styles";

/**
 * Editor de un día de rutina. Server Component: todo son <form> con Server
 * Actions. Cada ejercicio se despliega con <details> para editar sus números.
 */
export function DayEditor({ day, catalog }: { day: RoutineDay; catalog: string[] }) {
  const last = day.exercises.length - 1;

  return (
    // Escritorio: a la izquierda el día y "Añadir"; a la derecha la lista de ejercicios.
    // En celular se apilan en el orden del código (día → ejercicios → añadir).
    <div className="space-y-4 lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-x-6 lg:gap-y-4 lg:space-y-0">
      {/* Nombre del día y si es descanso */}
      <Card className="lg:col-start-1 lg:row-start-1">
        <form action={saveDay} className="space-y-3">
          <input type="hidden" name="id" value={day.id} />
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-400">Nombre del día D{day.day_number}</span>
            <input name="name" defaultValue={day.name} required maxLength={40} className={`${inputCls} uppercase`} />
          </label>
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3">
            <span className="flex items-center gap-2 text-sm text-slate-200">
              <Icon name="moon" size={16} className="text-indigo-300" /> Día de descanso
            </span>
            <input name="is_rest" type="checkbox" defaultChecked={day.is_rest} className="h-5 w-5 accent-indigo-500" />
          </label>
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3">
            <span className="text-sm text-slate-200">
              Día opcional
              <span className="block text-[11px] text-slate-500">Si no lo haces, no sale como pendiente.</span>
            </span>
            <input name="is_optional" type="checkbox" defaultChecked={day.is_optional} className="h-5 w-5 accent-indigo-500" />
          </label>
          <SubmitButton className={`${secondaryBtn} w-full`}>Guardar día</SubmitButton>
        </form>
      </Card>

      {/* Ejercicios del día */}
      {day.exercises.length === 0 ? (
        <Card className="text-center text-sm text-slate-400 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          Este día no tiene ejercicios. Añade el primero.
        </Card>
      ) : (
        <div className="space-y-2 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <h2 className="px-1 text-base font-semibold text-white">Ejercicios</h2>
          {day.exercises.map((ex, i) => (
            <Card key={ex.id} className="p-0">
              <div className="flex items-center gap-1 pr-1">
                <details className="group min-w-0 flex-1">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 pl-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/5 text-xs font-semibold text-slate-400">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-white">{ex.name}</span>
                      <span className="text-[11px] text-slate-500">
                        {ex.sets} × {ex.min_reps}–{ex.max_reps} · {Math.round((ex.rest_seconds / 60) * 10) / 10} min
                        {ex.is_unilateral && " · unilateral"}
                        {ex.weight_step !== null && ` · salto ${ex.weight_step} kg`}
                      </span>
                    </span>
                    <Icon name="pencil" size={14} className="shrink-0 text-slate-500 group-open:text-indigo-300" />
                  </summary>

                  <div className="space-y-2 px-4 pb-4 pt-1">
                    <form action={saveRoutineExercise} className="space-y-2">
                      <input type="hidden" name="id" value={ex.id} />
                      <input type="hidden" name="exercise_id" value={ex.exercise_id} />
                      <div className="grid grid-cols-4 gap-2">
                        <NumField name="sets" label="Series" value={ex.sets} />
                        <NumField name="min_reps" label="Reps mín" value={ex.min_reps} />
                        <NumField name="max_reps" label="Reps máx" value={ex.max_reps} />
                        <NumField name="rest_seconds" label="Desc. (s)" value={ex.rest_seconds} />
                      </div>
                      <WeightStepField value={ex.weight_step} />
                      <UnilateralToggle checked={ex.is_unilateral} />
                      <PerGymToggle checked={ex.per_gym} />
                      <SubmitButton className={`${primaryBtn} w-full`}>Guardar cambios</SubmitButton>
                    </form>
                    <form action={removeRoutineExercise.bind(null, ex.id)}>
                      <SubmitButton className={`${dangerBtn} w-full`} pendingText="Quitando…">
                        <Icon name="trash" size={16} /> Quitar del día
                      </SubmitButton>
                    </form>
                  </div>
                </details>

                {/* Reordenar */}
                <div className="flex shrink-0 flex-col self-start pt-1">
                  <form action={moveRoutineExercise.bind(null, ex.id, "up")}>
                    <button type="submit" disabled={i === 0} aria-label={`Subir ${ex.name}`} className={`${iconBtn} h-9 disabled:opacity-20`}>
                      <Icon name="chevronUp" size={18} />
                    </button>
                  </form>
                  <form action={moveRoutineExercise.bind(null, ex.id, "down")}>
                    <button type="submit" disabled={i === last} aria-label={`Bajar ${ex.name}`} className={`${iconBtn} h-9 disabled:opacity-20`}>
                      <Icon name="chevronDown" size={18} />
                    </button>
                  </form>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Añadir ejercicio */}
      <Card className="space-y-3 lg:col-start-1 lg:row-start-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-white">
          <Icon name="plus" size={18} className="text-indigo-300" /> Añadir ejercicio
        </h2>
        <form action={addRoutineExercise} className="space-y-2">
          <input type="hidden" name="day_id" value={day.id} />
          {/* datalist: sugiere ejercicios que ya existen (así se reutiliza su historial). */}
          <input
            name="name"
            list="exercise-catalog"
            required
            maxLength={80}
            placeholder="Ej. Press Banca"
            aria-label="Nombre del ejercicio"
            className={inputCls}
          />
          <datalist id="exercise-catalog">
            {catalog.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <div className="grid grid-cols-3 gap-2">
            <NumField name="sets" label="Series" value={3} />
            <NumField name="min_reps" label="Reps mín" value={8} />
            <NumField name="max_reps" label="Reps máx" value={12} />
          </div>
          <UnilateralToggle checked={false} />
          <PerGymToggle checked />
          <SubmitButton className={`${primaryBtn} w-full`} pendingText="Añadiendo…">
            Añadir a {day.name}
          </SubmitButton>
        </form>
      </Card>
    </div>
  );
}

/**
 * Salto de peso de la máquina o mancuerna (ej. polea de 5 en 5).
 * Vacío = automático. Lo usan las recomendaciones para sugerir pesos reales.
 */
function WeightStepField({ value }: { value: number | null }) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3">
      <span className="text-sm text-slate-200">
        Salto de peso (kg)
        <span className="block text-[11px] text-slate-500">Cuánto sube la máquina. Vacío = automático (2.5)</span>
      </span>
      <span className="w-20 shrink-0">
        <input
          name="weight_step"
          inputMode="decimal"
          defaultValue={value ?? ""}
          placeholder="2.5"
          aria-label="Salto de peso en kg"
          className={numCls}
        />
      </span>
    </label>
  );
}

/** Unilateral: en el entreno cada serie tendrá reps para lado derecho e izquierdo. */
function UnilateralToggle({ checked }: { checked: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3">
      <span className="text-sm text-slate-200">
        Unilateral
        <span className="block text-[11px] text-slate-500">Reps por separado: derecho e izquierdo</span>
      </span>
      <input name="is_unilateral" type="checkbox" defaultChecked={checked} className="h-5 w-5 accent-indigo-500" />
    </label>
  );
}

/** Máquina o polea: el peso cambia según el gimnasio, así que el historial se separa. */
function PerGymToggle({ checked }: { checked: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3 py-1.5">
      <span className="text-sm text-slate-200">
        Máquina o polea
        <span className="block text-[11px] text-slate-500">Historial por gimnasio. Desmárcalo en mancuernas o peso corporal</span>
      </span>
      <input name="per_gym" type="checkbox" defaultChecked={checked} className="h-5 w-5 shrink-0 accent-indigo-500" />
    </label>
  );
}

function NumField({ name, label, value }: { name: string; label: string; value: number }) {
  return (
    <label className="space-y-1">
      <span className="block text-center text-[10px] text-slate-400">{label}</span>
      <input name={name} inputMode="numeric" required defaultValue={value} className={numCls} />
    </label>
  );
}
