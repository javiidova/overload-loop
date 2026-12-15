/** Barra de progreso accesible (lee bien con lector de pantalla). */
export function ProgressBar({
  percent,
  colorClass,
  label,
}: {
  percent: number;
  colorClass: string;
  label: string;
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800"
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${colorClass}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
