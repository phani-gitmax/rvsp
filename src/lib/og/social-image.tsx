import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { eventConfig, getTimeDisplay } from "@/config/event";

export const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 };
export const SOCIAL_IMAGE_ALT = eventConfig.seo.ogImageAlt;

const PAPER = "#fffaf2";
const NAVY = "#1a394e";
const ORANGE = "#f46c24";
const ORANGE_TEXT = "#b84a12";

async function loadAssets() {
  const fontDir = join(process.cwd(), "src/assets/fonts");
  const [display, sans, sansBold, logo] = await Promise.all([
    readFile(join(fontDir, "PlayfairDisplay-Medium.ttf")),
    readFile(join(fontDir, "Montserrat-Medium.ttf")),
    readFile(join(fontDir, "Montserrat-SemiBold.ttf")),
    eventConfig.organisation.logo.src
      ? readFile(join(process.cwd(), "public", eventConfig.organisation.logo.src))
      : Promise.resolve(null),
  ]);
  return {
    fonts: [
      { name: "Playfair", data: display, weight: 500 as const, style: "normal" as const },
      { name: "Montserrat", data: sans, weight: 500 as const, style: "normal" as const },
      { name: "Montserrat", data: sansBold, weight: 600 as const, style: "normal" as const },
    ],
    logoDataUrl: logo ? `data:image/png;base64,${logo.toString("base64")}` : null,
  };
}

// Read once when the module loads, so the image can be prerendered at build time.
const assets = await loadAssets();

function lines(base: number, color: string, mid: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const d = i * 10;
    return (
      <path
        key={`${color}${i}`}
        d={`M${base + d} -10 C${base + d} 180 ${mid + d} 200 ${mid + d} 330 S${base + d} 480 ${base + d} 640`}
        stroke={color}
        strokeWidth={1.6}
        fill="none"
      />
    );
  });
}

/** WhatsApp/Open Graph preview in the style of the printed invitation. */
export async function renderSocialImage() {
  const { date, venue, tagline, organisation } = eventConfig;
  const { fonts, logoDataUrl } = assets;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: PAPER,
          fontFamily: "Montserrat",
          color: NAVY,
        }}
      >
        <svg
          width="300"
          height="630"
          viewBox="0 0 300 630"
          style={{ position: "absolute", right: 0, top: 0, opacity: 0.9 }}
        >
          {lines(150, ORANGE, 60)}
          {lines(215, NAVY, 150)}
        </svg>

        <div style={{ display: "flex", flexDirection: "column", padding: "56px 64px", width: 860 }}>
          {logoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoDataUrl} width={330} height={98} alt="" />
          ) : (
            <div style={{ fontSize: 40, letterSpacing: 10 }}>{organisation.shortName}</div>
          )}
          <div style={{ display: "flex", marginTop: 28, fontFamily: "Playfair", fontSize: 34 }}>
            {tagline}
          </div>
          <div style={{ display: "flex", width: 110, height: 4, background: ORANGE, marginTop: 14 }} />
          <div
            style={{
              display: "flex",
              marginTop: 22,
              fontSize: 22,
              letterSpacing: 6,
              color: ORANGE_TEXT,
              fontWeight: 600,
              textTransform: "uppercase",
            }}
          >
            You’re invited
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              marginTop: 4,
              fontFamily: "Playfair",
              fontSize: 84,
              lineHeight: 1,
            }}
          >
            DEEP ELEVATE
            <span style={{ fontSize: 52, letterSpacing: 14, marginLeft: 24 }}>2026</span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 30,
              paddingLeft: 20,
              borderLeft: `4px solid ${ORANGE}`,
            }}
          >
            <div style={{ display: "flex", fontSize: 34, fontWeight: 600 }}>{date.display}</div>
            <div style={{ display: "flex", fontSize: 28, marginTop: 6 }}>
              {getTimeDisplay()} · {venue.name}, {venue.city}
            </div>
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            top: 44,
            right: 330,
            width: 118,
            height: 118,
            borderRadius: 999,
            border: `2px solid ${NAVY}`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: PAPER,
          }}
        >
          <div style={{ display: "flex", width: 22, height: 2, background: ORANGE }} />
          <div style={{ display: "flex", fontFamily: "Playfair", fontSize: 44, lineHeight: 1.1 }}>12</div>
          <div style={{ display: "flex", fontFamily: "Playfair", fontSize: 14, letterSpacing: 3 }}>YEARS</div>
          <div style={{ display: "flex", width: 22, height: 2, background: ORANGE, marginTop: 4 }} />
        </div>
      </div>
    ),
    { ...SOCIAL_IMAGE_SIZE, fonts },
  );
}
