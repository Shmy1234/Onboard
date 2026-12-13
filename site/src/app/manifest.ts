import type { MetadataRoute } from "next";
import { TAGLINE } from "@/components/brand/Mark";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Onboard",
    short_name: "Onboard",
    description: TAGLINE,
    start_url: "/app",
    display: "standalone",
    background_color: "#141715",
    theme_color: "#141715",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/favicon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
