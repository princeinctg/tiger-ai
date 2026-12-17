import { ImageResponse } from "next/og";
export const runtime = "edge";
export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#7c3aed,#d946ef)", fontSize: 115 }}>🐯</div>
    ),
    { width: 192, height: 192 }
  );
}
