import type { Metadata } from "next";
import { VistaActividades } from "@/components/entreno/Vistas";

export const metadata: Metadata = { title: "Actividades" };

export default function Page() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-6 md:py-10">
      <VistaActividades />
    </div>
  );
}
