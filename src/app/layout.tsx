import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";

import { ThemeIcons } from "@/components/theme-icons";
import { PorteNotifications } from "@/components/ui/notifier";
import { cn } from "@/lib/utils";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "APSBEC Gestion",
    template: "%s · APSBEC",
  },
  description:
    "Outil de gestion des membres, des cotisations et de la caisse de l'APSBEC.",
  applicationName: "APSBEC Gestion",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "APSBEC",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-180.png", sizes: "180x180", type: "image/png" }],
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#279F14",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning className={cn(inter.variable)}>
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </head>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <ThemeIcons>
          {children}
          <PorteNotifications />
        </ThemeIcons>
        {process.env.NODE_ENV === "production" ? (
          <script
            dangerouslySetInnerHTML={{
              __html:
                "if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js',{scope:'/'})})}",
            }}
          />
        ) : null}
      </body>
    </html>
  );
}
