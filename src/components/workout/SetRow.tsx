"use client";

import { useRef, useState, useTransition } from "react";
import type { SetLog } from "@/types/domain";
import { kg, progressBadge } from "@/lib/progression";
import { Icon } from "@/components/ui/Icon";

type Ghost = { weight_kg: number | null; reps: number } | undefined;

/**
 * Una serie: [S1] [kg] [reps] [✓]. Pensada para una mano:
 *  - inputs grandes (h-12) con teclado numérico del celular;
 *  - si dejas el kg vacío, al tocar ✓ usa el sugerido (el de la recomendación
 *    de hoy o el de tu serie anterior), que se ve en gris como placeholder;
 *  - el placeholder de reps es tu objetivo de hoy;
 *  - ✓ guarda y arranca el descanso. Tocar ✓ de nuevo desmarca la serie.
 *  - el badge (🔥 / ↑) se calcula en vivo mientras escribes.
 *  - unilateral: dos campos de reps (derecho e izquierdo). Si solo llenas el
 *    derecho, al tocar ✓ el izquierdo se copia (hiciste lo mismo con ambos).
 *    Para comparar con la semana pasada cuenta el lado más débil.
 */
export function SetRow({
  setNumber,
  unilateral = false,
  initial,
  ghost,
  suggestedKg,
  targetReps,
  onSave,
  onCompleted,
}: {
  setNumber: number;
  unilateral?: boolean;
  initial: SetLog | undefined;
  ghost: Ghost;
  suggestedKg: number | null;
  targetReps: number | null;
  onSave: (v: { weightKg: number | null; reps: number | null; repsLeft: number | null; completed: boolean }) => Promise<void>;
  onCompleted: () => void;
}) {
  const [weight, setWeight] = useState(initial?.weight_kg?.toString() ?? "");
  const [reps, setReps] = useState(initial?.reps?.toString() ?? "");
  const [repsLeft, setRepsLeft] = useState(initial?.reps_left?.toString() ?? "");
  const [done, setDone] = useState(initial?.completed ?? false);
  const [, startTransition] = useTransition();
  const [error, setError] = useState(false);
  const repsRef = useRef<HTMLInputElement>(null);
  const saved = useRef({ weight, reps, repsLeft, done });

  const weightNum = parse(weight) ?? (done ? suggestedKg : null);
  const right = parse(reps);
  const left = unilateral ? parse(repsLeft) : null;
  const repsNum = right !== null && left !== null ? Math.min(right, left) : right;
  const badge = progressBadge({ weight_kg: weightNum, reps: repsNum }, ghost);

  type State = { weight: string; reps: string; repsLeft: string; done: boolean };

  function persist(next: State) {
    const prev = saved.current;
    if (
      prev.weight === next.weight &&
      prev.reps === next.reps &&
      prev.repsLeft === next.repsLeft &&
      prev.done === next.done
    )
      return;
    saved.current = next;
    setError(false);
    startTransition(async () => {
      try {
        await onSave({
          weightKg: parse(next.weight),
          reps: parse(next.reps),
          repsLeft: unilateral ? parse(next.repsLeft) : null,
          completed: next.done,
        });
      } catch {
        saved.current = prev;
        setError(true);
      }
    });
  }

  function toggleDone() {
    if (done) {
      setDone(false);
      persist({ weight, reps, repsLeft, done: false });
      return;
    }
    if (parse(reps) === null) {
      repsRef.current?.focus(); // sin reps no hay serie: te llevamos al campo
      return;
    }
    const w = weight === "" && suggestedKg !== null ? kg(suggestedKg) : weight;
    const l = unilateral && repsLeft === "" ? reps : repsLeft;
    setWeight(w);
    setRepsLeft(l);
    setDone(true);
    persist({ weight: w, reps, repsLeft: l, done: true });
    onCompleted();
  }

  const input =
    "h-12 w-full rounded-xl border bg-slate-950/80 text-center text-base font-semibold tabular-nums text-white placeholder:font-normal placeholder:text-slate-600 transition focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";

  return (
    <li className="flex items-center gap-2">
      <span className={`w-8 shrink-0 text-center text-xs font-bold ${done ? "text-emerald-400" : "text-slate-500"}`}>
        S{setNumber}
      </span>

      <label className="flex-1">
        <span className="sr-only">Kilos serie {setNumber}</span>
        <input
          inputMode="decimal"
          enterKeyHint="next"
          value={weight}
          placeholder={suggestedKg !== null ? kg(suggestedKg) : "kg"}
          onChange={(e) => setWeight(e.target.value.replace(",", "."))}
          onBlur={() => persist({ weight, reps, repsLeft, done })}
          className={`${input} ${done ? "border-emerald-500/40" : "border-white/10"}`}
        />
      </label>

      <label className="flex-1">
        <span className="sr-only">
          {unilateral ? "Repeticiones lado derecho" : "Repeticiones"} serie {setNumber}
        </span>
        <input
          ref={repsRef}
          inputMode="numeric"
          enterKeyHint="done"
          value={reps}
          placeholder={targetReps !== null ? String(targetReps) : ghost ? String(ghost.reps) : "reps"}
          onChange={(e) => setReps(e.target.value.replace(/\D/g, ""))}
          onBlur={() => persist({ weight, reps, repsLeft, done })}
          className={`${input} ${done ? "border-emerald-500/40" : "border-white/10"}`}
        />
      </label>

      {unilateral && (
        <label className="flex-1">
          <span className="sr-only">Repeticiones lado izquierdo serie {setNumber}</span>
          <input
            inputMode="numeric"
            enterKeyHint="done"
            value={repsLeft}
            // vacío = igual que el derecho: se ve como sugerencia
            placeholder={reps !== "" ? reps : "izq"}
            onChange={(e) => setRepsLeft(e.target.value.replace(/\D/g, ""))}
            onBlur={() => persist({ weight, reps, repsLeft, done })}
            className={`${input} ${done ? "border-emerald-500/40" : "border-white/10"}`}
          />
        </label>
      )}

      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={`Serie ${setNumber} completada`}
        onClick={toggleDone}
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition active:scale-95 ${
          done
            ? "border-emerald-400 bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20"
            : "border-white/15 text-slate-500 hover:bg-white/5"
        }`}
      >
        <Icon name="check" size={22} strokeWidth={3} />
      </button>

      <span className="w-14 shrink-0 text-right text-[11px] font-semibold leading-tight">
        {error ? (
          <span className="text-rose-400">Sin guardar</span>
        ) : badge ? (
          <span className={badge.kind === "weight" ? "text-amber-300" : "text-emerald-300"}>{badge.text}</span>
        ) : null}
      </span>
    </li>
  );
}

function parse(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
