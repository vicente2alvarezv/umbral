import type { Metadata } from "next";
import { Propuestas } from "@/components/propuestas/Propuestas";

export const metadata: Metadata = {
  title: "Propuestas de portada",
  robots: { index: false, follow: false },
};

export default function PaginaPropuestas() {
  return <Propuestas />;
}
