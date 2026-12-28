import type { Metadata, Viewport } from "next";
import { appUrl } from "@/lib/env";
import "@fontsource-variable/montserrat/index.css";
import "@fontsource/oranienbaum/400.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl() || "http://localhost:3000"),
  title: { default: "Mader Arte: muebles de madera a medida", template: "%s | Mader Arte" },
  description: "Diseño, fabricación e instalación de cocinas integrales, clósets, puertas, muebles de baño, bibliotecas, molduras decorativas y mobiliario a medida.",
  applicationName: "Mader Arte",
  appleWebApp: { capable: true, title: "Mader Arte", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#1e2a3a", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO">
      <body>{children}</body>
    </html>
  );
}
