import {getPortalLocale} from '@/lib/portal/i18n';
import AuthCompleteClient from './AuthCompleteClient';

export const dynamic = 'force-dynamic';

export default async function AuthCompletePage() {
  return <AuthCompleteClient ru={await getPortalLocale()==='ru'} />;
}
