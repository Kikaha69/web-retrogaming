import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ma collection retrogaming",
    short_name: "Retrogaming",
    description: "Gestion de ma collection de consoles, ordinateurs, accessoires et jeux rétro",
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f8fafc",
    theme_color: "#4f46e5",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Ajouter un jeu", url: "/add?type=games", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Ajouter un matériel", url: "/add?type=hardware", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Statistiques", url: "/stats", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
