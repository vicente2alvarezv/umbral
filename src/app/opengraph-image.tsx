import { ImageResponse } from "next/og";

// La imagen que aparece al compartir el link (WhatsApp, Instagram, correo).
export const alt = "Umbral · Tu entrenador para correr, que se ajusta con tus datos";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Imagen() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#06070b",
        color: "#f4f5f1",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <svg width="96" height="96" viewBox="0 0 64 64">
          <rect width="64" height="64" rx="18" fill="#0f1219" />
          <path
            d="M17 14v20a15 15 0 0 0 30 0V14"
            fill="none"
            stroke="#d4ff3a"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M26 14v20a6 6 0 0 0 12 0V14"
            fill="none"
            stroke="#f4f5f1"
            strokeOpacity="0.55"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="M14 20h10M40 20h10" stroke="#f4f5f1" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div style={{ fontSize: 56, fontWeight: 700, letterSpacing: -2 }}>Umbral</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -3, lineHeight: 1.05 }}>
          Un plan que se ajusta a cómo estás de verdad
        </div>
        <div style={{ fontSize: 32, color: "#a6adbb" }}>
          Tu entrenador para correr, con tus datos de Strava y Garmin.
        </div>
      </div>
      <div
        style={{ display: "flex", height: 10, width: 220, borderRadius: 10, background: "#d4ff3a" }}
      />
    </div>,
    size,
  );
}
