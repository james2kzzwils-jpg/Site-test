import { MarketingHome, pageMeta } from '@/lib/marketing';

export const metadata = pageMeta('en');
export default function Page() {
  return <MarketingHome locale="en" />;
}
