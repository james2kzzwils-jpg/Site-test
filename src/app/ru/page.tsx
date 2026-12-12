import { MarketingHome, pageMeta } from '@/lib/marketing';

export const metadata = pageMeta('ru');
export default function Page() {
  return <MarketingHome locale="ru" />;
}
