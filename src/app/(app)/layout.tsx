import { AppHeader } from "@/components/layout/AppHeader";
import { TabBar } from "@/components/layout/TabBar";

/**
 * Layout de la zona privada. El paréntesis en (app) agrupa rutas SIN
 * cambiar la URL: /nutrition, /workout y /calendar comparten este marco.
 * pb-24 deja espacio para la barra de pestañas fija abajo (zona del pulgar).
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-full flex-1 bg-slate-950 pb-24 text-slate-100">
      <AppHeader />
      <main className="mx-auto max-w-md px-4 pt-4">{children}</main>
      <TabBar />
    </div>
  );
}
