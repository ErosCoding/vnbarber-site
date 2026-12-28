import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: "VN Barber",
    short_name: "VN Barber",
    description: "Agende, veja e remarque seus horários na VN Barber.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#eceae4",
    theme_color: "#eceae4",
    lang: "pt-BR",
    categories: ["lifestyle", "beauty"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Agendar", url: "/app/agendar", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Meus horários", url: "/app/horarios", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
