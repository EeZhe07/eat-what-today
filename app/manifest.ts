import type { MetadataRoute } from "next";
import { STRINGS } from "@/lib/strings";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: STRINGS.en.name,
    short_name: "Eat what",
    start_url: "/",
    display: "standalone",
    background_color: "#e3eae6",
    theme_color: "#e3eae6",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      // Fills the whole square, for Android phones that cut icons into their own shape.
      { src: "/icon-full-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
