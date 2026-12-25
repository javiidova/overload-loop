import type { Gym, ISODate } from "@/types/domain";
import { addGym, chooseGym } from "@/app/(app)/workout/actions";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { inputCls, secondaryBtn } from "@/components/ui/styles";

/**
 * Dónde entrenas. Plegado muestra solo el nombre; al abrirlo eliges otro o
 * agregas uno nuevo. La `key` lo vuelve a plegar cuando cambias de gimnasio.
 */
export function GymPicker({ date, gyms, activeId }: { date: ISODate; gyms: Gym[]; activeId: string | null }) {
  const active = gyms.find((g) => g.id === activeId);

  return (
    <Card className="p-0!">
      <details key={`${date}-${activeId}`} className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4">
          <Icon name="dumbbell" size={16} className="text-indigo-300" />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">
            {active?.name ?? "Elige tu gimnasio"}
          </span>
          <Icon name="chevronDown" size={16} className="text-slate-500 transition group-open:rotate-180" />
        </summary>
        <div className="space-y-2 px-4 pb-4">
          {gyms
            .filter((g) => g.id !== activeId)
            .map((g) => (
              <form key={g.id} action={chooseGym.bind(null, date, g.id)}>
                <SubmitButton className={`${secondaryBtn} w-full`} pendingText="Cambiando…">
                  Cambiar a {g.name}
                </SubmitButton>
              </form>
            ))}
          <form action={addGym.bind(null, date)} className="flex gap-2">
            <input name="name" required maxLength={40} placeholder="Otro gimnasio" aria-label="Nombre del gimnasio" className={inputCls} />
            <SubmitButton className={`${secondaryBtn} shrink-0`} pendingText="…">
              Agregar
            </SubmitButton>
          </form>
          <p className="text-[11px] leading-snug text-slate-500">
            En máquinas y poleas, el peso sugerido y los récords son de cada gimnasio.
          </p>
        </div>
      </details>
    </Card>
  );
}
