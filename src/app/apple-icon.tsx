import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#070E22",
      }}
    >
      <svg width="140" height="140" viewBox="0 0 32 32">
        <circle
          cx="16"
          cy="16"
          r="11.5"
          fill="none"
          stroke="#7CC4FF"
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />
        <circle cx="16" cy="16" r="5.2" fill="#F5B83D" />
        <circle cx="24.2" cy="7.9" r="1.9" fill="#7CC4FF" />
      </svg>
    </div>,
    size,
  );
}
