import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { eventConfig, getTimeDisplay } from "@/config/event";

export const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 };
export const SOCIAL_IMAGE_ALT = eventConfig.seo.ogImageAlt;

const IVORY = "#fbf7ee";
const FOREST = "#1e3a2b";
const FOREST_SOFT = "#3d5747";
const ORANGE = "#a24b12";
const GOLD = "#b8923f";
const GOLD_TEXT = "#7d5f1e";

async function loadFonts() {
  const dir = join(process.cwd(), "src/assets/fonts");
  const [display, italic, sans] = await Promise.all([
    readFile(join(dir, "CormorantGaramond-SemiBold.ttf")),
    readFile(join(dir, "CormorantGaramond-MediumItalic.ttf")),
    readFile(join(dir, "Inter-Medium.ttf")),
  ]);
  return [
    { name: "Cormorant", data: display, weight: 600 as const, style: "normal" as const },
    { name: "Cormorant", data: italic, weight: 500 as const, style: "italic" as const },
    { name: "Inter", data: sans, weight: 500 as const, style: "normal" as const },
  ];
}

// Read once when the module loads, so the image can be prerendered at build time.
const fonts = await loadFonts();

/** WhatsApp/Open Graph preview in the site's visual style. */
export async function renderSocialImage() {
  const { organisation, date, venue, tagline } = eventConfig;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: `radial-gradient(120% 80% at 50% 0%, rgba(217,192,138,0.45), ${IVORY} 62%)`,
          padding: 28,
          fontFamily: "Inter",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            border: `2px solid ${GOLD}`,
            borderRadius: 28,
            padding: "40px 60px",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 10,
              border: "1px solid rgba(184,146,63,0.4)",
              borderRadius: 20,
              display: "flex",
            }}
          />
          <div
            style={{
              display: "flex",
              fontFamily: "Cormorant",
              fontSize: 34,
              letterSpacing: 8,
              color: FOREST,
            }}
          >
            <span style={{ fontWeight: 600 }}>{organisation.shortName.split(" ")[0]?.toUpperCase()}</span>
            <span style={{ marginLeft: 14, color: ORANGE, fontWeight: 600 }}>
              {organisation.shortName.split(" ").slice(1).join(" ")}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 18 }}>
            <div style={{ width: 90, height: 1, background: GOLD, display: "flex" }} />
            <div
              style={{
                width: 14,
                height: 14,
                background: "#d46a1f",
                transform: "rotate(45deg)",
                margin: "0 16px",
                display: "flex",
              }}
            />
            <div style={{ width: 90, height: 1, background: GOLD, display: "flex" }} />
          </div>
          <div
            style={{
              marginTop: 22,
              fontSize: 24,
              letterSpacing: 7,
              color: ORANGE,
              textTransform: "uppercase",
            }}
          >
            You’re invited
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 6,
              fontFamily: "Cormorant",
              fontWeight: 600,
              fontSize: 112,
              lineHeight: 1,
              color: FOREST,
            }}
          >
            DEEP ELEVATE<span style={{ marginLeft: 26, color: GOLD_TEXT }}>2026</span>
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: "Cormorant",
              fontStyle: "italic",
              fontWeight: 500,
              fontSize: 40,
              color: FOREST_SOFT,
            }}
          >
            {tagline}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginTop: 34,
              padding: "16px 36px",
              borderRadius: 999,
              background: FOREST,
              color: IVORY,
              fontSize: 28,
            }}
          >
            <span>{date.short}</span>
            <span style={{ margin: "0 18px", color: "#d9c08a" }}>·</span>
            <span>{getTimeDisplay()}</span>
            <span style={{ margin: "0 18px", color: "#d9c08a" }}>·</span>
            <span>
              {venue.name}, {venue.city}
            </span>
          </div>
        </div>
      </div>
    ),
    { ...SOCIAL_IMAGE_SIZE, fonts },
  );
}
