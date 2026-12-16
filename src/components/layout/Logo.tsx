/** Marca de Overload: el mismo degradado del ícono de la app. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <div
      className="flex items-center justify-center rounded-[28%] bg-gradient-to-tr from-indigo-500 to-emerald-400 font-black text-slate-950 shadow-lg shadow-indigo-500/20"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden
    >
      OV
    </div>
  );
}
