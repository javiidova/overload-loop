import { numCls } from "./styles";

/** Los cuatro campos kcal / proteína / carbos / grasas, reutilizados en metas e ingredientes. */
export function MacroInputs({
  defaults,
}: {
  defaults?: { kcal: number; protein_g: number; carbs_g: number; fat_g: number | null };
}) {
  const fields = [
    { name: "kcal", label: "kcal" },
    { name: "protein_g", label: "Prot. g" },
    { name: "carbs_g", label: "Carbos g" },
    { name: "fat_g", label: "Grasas g" },
  ] as const;
  return (
    <div className="grid grid-cols-4 gap-2">
      {fields.map((f) => (
        <label key={f.name} className="space-y-1">
          <span className="block text-center text-[10px] text-slate-400">{f.label}</span>
          <input
            name={f.name}
            inputMode="decimal"
            required
            defaultValue={defaults ? String(defaults[f.name] ?? "") : ""}
            placeholder="0"
            className={numCls}
          />
        </label>
      ))}
    </div>
  );
}
