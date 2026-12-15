import { redirect } from "next/navigation";

/** "/" no tiene contenido propio: la pantalla principal es Nutrición. */
export default function Home() {
  redirect("/nutrition");
}
