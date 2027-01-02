import type { Metadata, Viewport } from "next";
import { Fraunces, Outfit } from "next/font/google";
import "./globals.css";
import { RegisterSW } from "@/components/RegisterSW";
import { APP_NAME } from "@/lib/brand";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";
import { NativeBoot } from "@/components/NativeBoot";
import { ShortcutBoot } from "@/components/ShortcutBoot";
import { BillingBoot } from "@/components/BillingBoot";
import { OfflineBanner } from "@/components/OfflineBanner";

const serif = Fraunces({ subsets: ["latin"], variable: "--font-serif" });
const sans = Outfit({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: APP_NAME,
  description: "A gallery shelf for the books you keep, the releases you watch, and the rooms you arrange.",
  applicationName: APP_NAME,
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#faf7f2",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://covers.openlibrary.org" />
        <link rel="preconnect" href="https://archive.org" />
        <link rel="dns-prefetch" href="https://books.google.com" />
        <link rel="dns-prefetch" href="https://books.googleusercontent.com" />
        <meta property="og:title" content="Bookdrift" />
        <meta property="og:description" content="A gallery shelf for the books you keep, the releases you watch, and the rooms you arrange." />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body className={`${serif.variable} ${sans.variable}`}>
        <AppErrorBoundary>
          <OfflineBanner />
          <NativeBoot />
          <ShortcutBoot />
          <BillingBoot />
          {children}
        </AppErrorBoundary>
        <RegisterSW />
      </body>
    </html>
  );
}
