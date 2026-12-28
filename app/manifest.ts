import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mader Arte", short_name: "Mader Arte", description: "Gestión de proyectos de Mader Arte",
    lang: "es-CO", start_url: "/app", scope: "/", display: "standalone",
    background_color: "#1e2a3a", theme_color: "#1e2a3a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
