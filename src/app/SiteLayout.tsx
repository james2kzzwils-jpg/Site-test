import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import ConsentAnalytics from "@/components/ConsentAnalytics";
import CookieConsent from "@/components/CookieConsent";
import TelegramFloat from "@/components/TelegramFloat";

const interSans = Inter({
  variable: "--font-display",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
});

export const baseMetadata: Metadata = {
  metadataBase: new URL("https://aepovcg.pro"),
  title: { default: "Epov Creative Labs", template: "%s — Epov Creative Labs" },
  creator: "Andrey Epov",
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large" } },
};

export default function SiteLayout({ children, locale = 'en', marketing = false }: {
  children: React.ReactNode;
  locale?: 'en' | 'ru';
  marketing?: boolean;
}) {
  return (
    <html lang={locale} className={`${interSans.variable} ${jetbrainsMono.variable} antialiased`}>
      <body>
        {marketing && <ConsentAnalytics />}
        <Providers locale={locale}>
          {children}
          {marketing && <CookieConsent />}
          {marketing && <TelegramFloat />}
        </Providers>
      </body>
    </html>
  );
}
