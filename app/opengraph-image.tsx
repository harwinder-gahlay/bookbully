import { ImageResponse } from "next/og";

export const alt = "BookBully. Reclaim your attention. Expand your mind.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#F7F5EF", color: "#20231F" }}>
        <div style={{ fontSize: 40 }}>BookBully</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 88, lineHeight: 1.08, letterSpacing: -2 }}>
          <span>Reclaim your attention.</span>
          <span>Expand your mind.</span>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {Array.from({ length: 10 }, (_, i) => <div key={i} style={{ width: 34, height: 64, background: i < 7 ? "#3E5039" : "#F7F5EF", border: "2px solid #3E5039" }} />)}
        </div>
      </div>
    ),
    size,
  );
}
