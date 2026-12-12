import SiteLayout, { baseMetadata } from '@/app/SiteLayout';

export const metadata = baseMetadata;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteLayout locale="ru" marketing>{children}</SiteLayout>;
}
