import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BrainDrop AI — On-Device Second Brain",
    short_name: "BrainDrop",
    description:
      "Privacy-first hybrid research workspace powered by Chrome Built-in AI Gemini Nano and sanitized Firebase AI Logic.",
    start_url: "/notes",
    display: "standalone",
    background_color: "#FFFCF8",
    theme_color: "#12110E",
    orientation: "any",
    categories: ["productivity", "education", "utilities"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
