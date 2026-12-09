import type { Metadata } from "next";
import { VistaHoy } from "@/components/entreno/Vistas";

export const metadata: Metadata = { title: "Hoy" };

export default function Page() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-10">
      <VistaHoy />
    </div>
  );
}
