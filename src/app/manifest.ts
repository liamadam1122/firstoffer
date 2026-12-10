import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "firstoffer",
    short_name: "firstoffer",
    description:
      "Swipe cafés, shops and restaurants hiring near you. Save the ones you like and firstoffer writes the application email.",
    start_url: "/stack",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f3efe6",
    theme_color: "#f3efe6",
    categories: ["business", "productivity", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Swipe jobs", short_name: "Swipe", url: "/stack", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Saved jobs", short_name: "Saved", url: "/tracker", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
