import type { Metadata, Viewport } from "next";
import { Outfit, Geist_Mono } from "next/font/google";
import packageJson from "../../package.json";
import { ToastProvider } from "@/components/Toast";
import VersionLogger from "@/components/VersionLogger";
import "./globals.css";
import "./animations.scss";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Monie Kawaai",
  description: "Tienda de figuras y coleccionables Monie Kawaai",
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    title: "Moonie POS",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#8b5cf6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${geistMono.variable} h-full w-full antialiased`}
    >
      <body className="h-full w-full flex flex-col bg-[var(--background)] text-[var(--foreground)]">
        <VersionLogger version={packageJson.version} />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
