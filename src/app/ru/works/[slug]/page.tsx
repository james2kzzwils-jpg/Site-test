import { CasePage, caseParams, caseMeta } from '@/lib/marketing';

export const dynamicParams = false;
export function generateStaticParams() { return caseParams(); }
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  return caseMeta('ru', (await params).slug);
}
export default async function Page({ params }: Props) {
  return <CasePage locale="ru" slug={(await params).slug} />;
}
