import type { MetadataRoute } from "next";

/**
 * Web App Manifest (PWA). Next lo sirve en /manifest.webmanifest y agrega el
 * <link rel="manifest"> solo. Con esto el celular ofrece "Instalar app" /
 * "Agregar a pantalla de inicio" y la abre a pantalla completa, sin barra del navegador.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Overload",
    short_name: "Overload",
    description: "Sobrecarga progresiva, macros y constancia.",
    lang: "es",
    start_url: "/workout",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#020617", // slate-950: color de la pantalla de carga
    theme_color: "#0f172a", // slate-900: color de la barra de estado
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // "maskable": Android lo recorta en círculo/gota; el logo deja margen de seguridad.
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Rutina de hoy", url: "/workout", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Macros de hoy", url: "/nutrition", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
