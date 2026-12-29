import type { Metadata } from "next";
import { Barlow_Condensed, Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { ThemeProvider } from "./components/ThemeProvider";
import { AuthSessionGuard } from "./components/AuthSessionGuard";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/product";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext"] });
const barlowCondensed = Barlow_Condensed({ variable: "--font-barlow-condensed", weight: ["500", "600", "700"], subsets: ["latin", "latin-ext"] });
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const siteDescription = "Pomoc w wyborze gry lub akcesorium oraz odpowiedzi oparte na dostępnych informacjach o ofercie.";

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: `${PRODUCT_NAME} — ${PRODUCT_TAGLINE}`,
  description: siteDescription,
  openGraph: {
    type: "website",
    locale: "pl_PL",
    siteName: PRODUCT_NAME,
    title: `${PRODUCT_NAME} — ${PRODUCT_TAGLINE}`,
    description: siteDescription,
  },
};

const themeBootstrap = `try{var t=localStorage.getItem('doradca-sklepu-theme')||localStorage.getItem('studio-nova-theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t}}catch{}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${barlowCondensed.variable}`}>
      <body>
        <Script id="theme-bootstrap" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
        <ThemeProvider><AuthSessionGuard>{children}</AuthSessionGuard></ThemeProvider>
      </body>
    </html>
  );
}
