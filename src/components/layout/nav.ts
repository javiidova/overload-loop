import type { IconName } from "@/components/ui/Icon";

/**
 * Secciones de la app. Una sola lista que usan la barra inferior (celular)
 * y el menú lateral (escritorio): si agregas una sección, aparece en ambas.
 * `match`: rutas que marcan la sección como activa (ej. Mi plan → Macros).
 */
export const NAV_ITEMS: { href: string; label: string; icon: IconName; match: string[] }[] = [
  { href: "/nutrition", label: "Macros", icon: "utensils", match: ["/nutrition", "/plan", "/body"] },
  { href: "/workout", label: "Rutina", icon: "dumbbell", match: ["/workout", "/routine"] },
  { href: "/progress", label: "Progreso", icon: "trending", match: ["/progress"] },
  { href: "/calendar", label: "Calendario", icon: "calendar", match: ["/calendar"] },
];

export const isActive = (pathname: string, match: string[]) => match.some((m) => pathname.startsWith(m));
