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
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
