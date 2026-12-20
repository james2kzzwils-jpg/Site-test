import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import Providers from "./providers";
import ConsentAnalytics from "@/components/ConsentAnalytics";
import CookieConsent from "@/components/CookieConsent";
import "./artist.css";
import "./folio.css";

export const baseMetadata: Metadata = {
  metadataBase: new URL("https://aepovcg.pro"),
  title: { default: "Andrey Epov", template: "%s — Andrey Epov" },
  creator: "Andrey Epov",
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large" } },
};

export default function SiteLayout({ children, locale = 'en', marketing = false }: {
  children: React.ReactNode;
  locale?: 'en' | 'ru';
  marketing?: boolean;
}) {
  return (
    <html lang={locale} data-scroll-behavior={marketing ? "smooth" : undefined} className="antialiased">
      <body className={marketing ? 'ae-site' : undefined}>
        {marketing && <ConsentAnalytics />}
        <Providers locale={locale} marketing={marketing}>
          {children}
          {marketing && <CookieConsent />}
        </Providers>
      </body>
    </html>
  );
}
