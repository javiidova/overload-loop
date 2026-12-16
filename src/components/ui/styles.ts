/**
 * Clases compartidas de la app (mini "design system").
 * Un solo lugar para el estilo de inputs y botones = todo se ve consistente.
 */
export const inputCls =
  "h-11 w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20";
export const numCls = `${inputCls} text-center tabular-nums`;

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60";
export const primaryBtn = `${btnBase} h-11 bg-indigo-500 px-4 text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-400`;
export const secondaryBtn = `${btnBase} h-11 border border-white/10 bg-white/5 px-4 text-slate-200 hover:bg-white/10`;
export const ghostBtn = `${btnBase} h-11 px-3 text-slate-300 hover:bg-white/5`;
export const dangerBtn = `${btnBase} h-11 px-3 text-rose-300 hover:bg-rose-500/10`;
export const iconBtn =
  "inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/5 active:scale-95";
