import { ImageResponse } from "next/og";
export const runtime = "edge";
export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#ea580c,#facc15)", fontSize: 307 }}>🐯</div>
    ),
    { width: 512, height: 512 }
  );
}
