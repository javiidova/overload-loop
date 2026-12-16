import { AppHeader } from "@/components/layout/AppHeader";
import { SideNav } from "@/components/layout/SideNav";
import { TabBar } from "@/components/layout/TabBar";

/**
 * Layout de la zona privada. El paréntesis en (app) agrupa rutas SIN
 * cambiar la URL: todas las pantallas comparten este marco.
 *
 * Diseño responsive (Tailwind: sin prefijo = celular, md: = 768px o más):
 *  - Celular: cabecera arriba, contenido angosto (max-w-md) y pestañas abajo.
 *  - Escritorio: menú lateral fijo (SideNav) y contenido ancho (max-w-6xl)
 *    para que cada pantalla use columnas.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative min-h-full flex-1 pb-28 text-slate-100 md:pb-12 md:pl-60">
      {/* Brillo sutil arriba: da profundidad sin distraer. */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.15),transparent_70%)]"
        aria-hidden
      />
      <SideNav />
      <AppHeader />
      <main className="mx-auto max-w-md px-4 pt-5 md:max-w-6xl md:px-8 md:pt-10">{children}</main>
      <TabBar />
    </div>
  );
}
