import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Doradca sklepu z grami",
    short_name: "Doradca gier",
    description: "Pomoc w wyborze gry lub akcesorium do Twojej platformy.",
    start_url: "/",
    display: "standalone",
    background_color: "#f2f7fb",
    theme_color: "#10233b",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
