import { CasePage, caseParams, caseMeta } from '@/lib/marketing';

export const dynamicParams = false;
export function generateStaticParams() { return caseParams(); }
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  return caseMeta('en', (await params).slug);
}
export default async function Page({ params }: Props) {
  return <CasePage locale="en" slug={(await params).slug} />;
}
