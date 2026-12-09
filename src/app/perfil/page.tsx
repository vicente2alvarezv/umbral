import type { Metadata } from "next";
import { VistaPerfil } from "@/components/entreno/MiPerfil";

export const metadata: Metadata = { title: "Mi perfil" };

export default function Page() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-6 md:py-10">
      <VistaPerfil />
    </div>
  );
}
