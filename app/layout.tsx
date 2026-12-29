import type { Metadata } from "next";
import { Barlow_Condensed, Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "./components/ThemeProvider";
import { AuthSessionGuard } from "./components/AuthSessionGuard";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "latin-ext"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  weight: ["500", "600", "700"],
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Doradca sklepu z grami — wybierz grę dla siebie",
  description: "Znajdź grę lub akcesorium do swojej platformy i sprawdź informacje o ofercie sklepu.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" className={`${geistSans.variable} ${geistMono.variable} ${barlowCondensed.variable}`}>
      <body>
        <ThemeProvider><AuthSessionGuard>{children}</AuthSessionGuard></ThemeProvider>
      </body>
    </html>
  );
}
