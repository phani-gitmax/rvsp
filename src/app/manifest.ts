import type { MetadataRoute } from "next";
import { eventConfig } from "@/config/event";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: eventConfig.seo.title,
    short_name: eventConfig.nameInText,
    description: eventConfig.seo.description,
    start_url: "/",
    display: "standalone",
    background_color: "#fbf7ee",
    theme_color: "#1e3a2b",
    icons: [
      { src: "/icon", sizes: "64x64", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
