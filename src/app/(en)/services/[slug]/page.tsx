import ServicePage, { serviceMeta } from '@/components/ServicePage';
import { serviceParams } from '@/lib/service-index';

export const dynamicParams = false;
export function generateStaticParams() { return serviceParams(); }
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  return serviceMeta('en', (await params).slug);
}

export default async function Page({ params }: Props) {
  return <ServicePage locale="en" slug={(await params).slug} />;
}
