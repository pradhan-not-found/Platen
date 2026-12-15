import type { Metadata, Viewport } from "next";
import { Courier_Prime, Fragment_Mono, Gelasio } from "next/font/google";
import "./globals.css";

// Paper type (typewriter serif with a true italic) and a sans-mono stand-in for
// Courier Prime Sans until its licensed files are added to /public/fonts.
const type = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--font-type" });
const label = Fragment_Mono({ subsets: ["latin"], weight: "400", variable: "--font-label" });
// Letter serif: Georgia where the system has it; Gelasio (drawn to Georgia's metrics) everywhere else, e.g. Android.
const serif = Gelasio({ subsets: ["latin"], weight: ["400"], variable: "--font-serif" });

export const metadata: Metadata = {
  title: "Platen — a typewriter for letters that matter",
  description: "A quiet typewriter for letters that matter. Write slowly, keep it forever.",
  applicationName: "Platen",
  appleWebApp: { capable: true, title: "Platen", statusBarStyle: "black-translucent" },
  icons: { icon: [{ url: "/icons/32", sizes: "32x32", type: "image/png" }, { url: "/icons/192", sizes: "192x192", type: "image/png" }], apple: "/icons/180" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${type.variable} ${label.variable} ${serif.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
