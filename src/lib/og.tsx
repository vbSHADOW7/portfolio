import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/content/content";

export const OG_SIZE = { width: 1200, height: 630 };

const fontDir = join(process.cwd(), "src", "fonts");
const fonts = Promise.all([
  readFile(join(fontDir, "unbounded-latin-700-normal.woff")),
  readFile(join(fontDir, "unbounded-latin-600-normal.woff")),
  readFile(join(fontDir, "instrument-sans-latin-600-normal.woff")),
  readFile(join(fontDir, "instrument-sans-latin-400-normal.woff")),
]);

// deterministic star dots
const STARS = Array.from({ length: 70 }, (_, i) => {
  const x = (i * 211.7) % 1200;
  const y = (i * 97.3 + (i % 7) * 41) % 630;
  return { x, y, s: i % 9 === 0 ? 3 : i % 3 === 0 ? 2 : 1.4, o: 0.25 + ((i * 37) % 60) / 100 };
});

type Opts = {
  title: string;
  line: string;
  lineColor: string;
  accent: string;
  eyebrow?: string;
  big?: boolean;
};

export async function ogImage({ title, line, lineColor, accent, eyebrow, big }: Opts) {
  const [u700, u600, i600, i400] = await fonts;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "#070E22",
        backgroundImage: `radial-gradient(circle at 82% 45%, ${accent}38 0%, transparent 45%), radial-gradient(circle at 10% 100%, #6A4BD622 0%, transparent 40%)`,
        fontFamily: "Instrument Sans",
        color: "#EEF1F8",
      }}
    >
      {STARS.map((s, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: s.x,
            top: s.y,
            width: s.s,
            height: s.s,
            borderRadius: 9,
            background: "#EEF1F8",
            opacity: s.o,
          }}
        />
      ))}
      {/* planet with its atmosphere glow and a thin ring */}
      <div
        style={{
          position: "absolute",
          right: 110,
          top: 150,
          width: 330,
          height: 330,
          borderRadius: 330,
          backgroundImage:
            "radial-gradient(circle at 30% 28%, #B79CFF 0%, #6A4BD6 22%, #2B3F7A 52%, #1B2C5C 72%, #0C1633 100%)",
          boxShadow: `0 0 90px ${accent}66, inset -40px -50px 80px #04081A`,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 20,
          top: 285,
          width: 510,
          height: 60,
          borderRadius: 510,
          border: "2px solid #F3E3B855",
          transform: "rotate(-14deg)",
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 80px",
          width: 760,
          height: "100%",
        }}
      >
        {eyebrow && (
          <div style={{ fontSize: 26, fontWeight: 600, color: accent, marginBottom: 22 }}>
            {eyebrow}
          </div>
        )}
        <div
          style={{
            fontFamily: "Unbounded",
            fontWeight: 700,
            fontSize: big ? 76 : 68,
            lineHeight: 1.05,
            letterSpacing: "-0.02em",
          }}
        >
          {title}
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: 32,
            fontWeight: 600,
            color: lineColor,
            lineHeight: 1.35,
          }}
        >
          {line}
        </div>
        <div style={{ marginTop: 48, fontSize: 22, color: "#8A96BA" }}>
          {site.url.replace("https://", "")}
        </div>
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        { name: "Unbounded", data: u700, weight: 700, style: "normal" },
        { name: "Unbounded", data: u600, weight: 600, style: "normal" },
        { name: "Instrument Sans", data: i600, weight: 600, style: "normal" },
        { name: "Instrument Sans", data: i400, weight: 400, style: "normal" },
      ],
    },
  );
}
