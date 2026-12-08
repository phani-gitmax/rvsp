import { ImageResponse } from "next/og";

/** Simple monogram icon: ivory "D" on forest green with an orange accent. */
export function renderBrandIcon(size: number) {
  const radius = Math.round(size * 0.22);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#1e3a2b",
          borderRadius: size >= 128 ? 0 : radius,
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            color: "#fbf7ee",
            fontSize: Math.round(size * 0.62),
            fontWeight: 700,
            fontFamily: "serif",
            lineHeight: 1,
            marginTop: -Math.round(size * 0.04),
          }}
        >
          D
        </div>
        <div
          style={{
            position: "absolute",
            bottom: Math.round(size * 0.16),
            width: Math.round(size * 0.34),
            height: Math.max(2, Math.round(size * 0.05)),
            background: "#d46a1f",
            borderRadius: 2,
            display: "flex",
          }}
        />
      </div>
    ),
    { width: size, height: size },
  );
}
