import type { Meal } from "@/types/domain";
import { archiveMeal, archiveMealItem, saveMeal, saveMealItem } from "@/app/(app)/plan/actions";
import { fmt } from "@/lib/macros";
import { MacroInputs } from "./MacroInputs";
import { dangerBtn, ghostBtn, inputCls, primaryBtn } from "./styles";
import { Icon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";

/**
 * Un bloque de comida editable. Todo son <form> con Server Actions:
 * no hace falta estado en el cliente. Cada ingrediente se despliega con
 * <details> para editarlo, así la lista queda compacta en el celular.
 */
export function MealEditor({ meal }: { meal: Meal }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-white/[0.06] bg-slate-900/70 shadow-xl shadow-black/20">
      <details className="group border-b border-white/[0.06]">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-3">
          <span className="text-sm font-semibold text-white">{meal.name}</span>
          <span className="text-[11px] text-indigo-300 group-open:hidden">Renombrar</span>
          <span className="hidden text-[11px] text-slate-500 group-open:inline">Cerrar</span>
        </summary>
        <div className="space-y-2 px-3 pb-3">
          <form action={saveMeal} className="flex gap-2">
            <input type="hidden" name="id" value={meal.id} />
            <input name="name" defaultValue={meal.name} required maxLength={60} aria-label="Nombre de la comida" className={inputCls} />
            <SubmitButton className={primaryBtn} pendingText="…">
              Guardar
            </SubmitButton>
          </form>
          <form action={archiveMeal.bind(null, meal.id)}>
            <SubmitButton className={`${dangerBtn} w-full`} pendingText="Quitando…">
              <Icon name="trash" size={16} /> Quitar esta comida del plan
            </SubmitButton>
          </form>
        </div>
      </details>

      <ul className="divide-y divide-white/[0.04]">
        {meal.items.map((item) => (
          <li key={item.id}>
            <details className="group">
              <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 active:bg-white/[0.03]">
                <span className="flex-1 text-sm text-slate-200">{item.name}</span>
                <span className="text-[11px] text-slate-500">
                  {fmt(item.kcal)} kcal · {fmt(item.protein_g)}P · {fmt(item.carbs_g)}C · {fmt(item.fat_g)}G
                </span>
                <Icon name="chevronRight" size={16} className="text-slate-500 transition group-open:rotate-90" />
              </summary>
              <div className="space-y-2 bg-slate-950/40 px-3 py-3">
                <form action={saveMealItem} className="space-y-2">
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="meal_id" value={meal.id} />
                  <input name="name" defaultValue={item.name} required maxLength={80} aria-label="Nombre" className={inputCls} />
                  <MacroInputs defaults={item} />
                  <SubmitButton className={`${primaryBtn} w-full`}>Guardar cambios</SubmitButton>
                </form>
                <form action={archiveMealItem.bind(null, item.id)}>
                  <SubmitButton className={`${dangerBtn} w-full`} pendingText="Quitando…">
                    <Icon name="trash" size={16} /> Quitar ingrediente
                  </SubmitButton>
                </form>
              </div>
            </details>
          </li>
        ))}
      </ul>

      <details className="group border-t border-white/[0.06]">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-center gap-1.5 text-xs font-semibold text-indigo-300">
          <Icon name="plus" size={16} /> Añadir ingrediente
        </summary>
        <form action={saveMealItem} className="space-y-2 px-3 pb-3">
          <input type="hidden" name="meal_id" value={meal.id} />
          <input name="name" required maxLength={80} placeholder="Ej. 150g Pechuga de pollo" aria-label="Nombre" className={inputCls} />
          <MacroInputs />
          <SubmitButton className={`${ghostBtn} w-full`} pendingText="Añadiendo…">
            Añadir a {meal.name}
          </SubmitButton>
        </form>
      </details>
    </section>
  );
}
