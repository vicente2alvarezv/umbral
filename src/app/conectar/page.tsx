import type { Metadata } from "next";
import { Conectar } from "@/components/entreno/Conectar";

export const metadata: Metadata = { title: "Conectar Strava y Garmin" };

export default function Page() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-6 md:py-10">
      <Conectar />
    </div>
  );
}
