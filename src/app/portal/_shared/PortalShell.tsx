import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import '../../globals.css';
import './portal.css';
import { getPortalLocale } from '@/lib/portal/i18n';

export default async function PortalShell({ children }: { children: React.ReactNode }) {
  return (
    <html className="antialiased" lang={await getPortalLocale()}>
      <body className="portal-shell">{children}</body>
    </html>
  );
}
