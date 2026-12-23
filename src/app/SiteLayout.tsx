import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import Providers from "./providers";
import ConsentAnalytics from "@/components/ConsentAnalytics";
import CookieConsent from "@/components/CookieConsent";
import TelegramFloat from "@/components/TelegramFloat";

export const baseMetadata: Metadata = {
  metadataBase: new URL("https://aepovcg.pro"),
  title: { default: "Epov Creative Labs", template: "%s — Epov Creative Labs" },
  creator: "Andrey Epov",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-video-preview": -1,
      "max-snippet": -1,
    },
  },
  other: {
    "llms-txt": "https://aepovcg.pro/llms.txt",
  },
};

export default function SiteLayout({ children, locale = 'en', marketing = false }: {
  children: React.ReactNode;
  locale?: 'en' | 'ru';
  marketing?: boolean;
}) {
  return (
    <html lang={locale} className="antialiased">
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
