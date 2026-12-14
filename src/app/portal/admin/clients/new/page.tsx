import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import {
  createSupabaseServerClient,
  createSupabaseAdminClient,
} from '@/lib/supabase/server';
import { getPublicPortalOriginFromHeaders } from '@/lib/portal/public-origin';
import PortalHeader from '../../../_shared/PortalHeader';
import Breadcrumb from '../../../_shared/Breadcrumb';
import { getPortalLocale, tFactory } from '@/lib/portal/i18n';

async function resolvePublicPortalOrigin(): Promise<string> {
  const h = await headers();
  return getPublicPortalOriginFromHeaders(h);
}

// Server action for creating a client + invitee. We use the secret
// client to generate the auth invite (bypass RLS), then attach them
// via client_members from the same flow.
async function createClientAction(formData: FormData) {
  'use server';
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/portal/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();
  if (profile?.role !== 'admin') redirect('/portal');

  const name = String(formData.get('name') ?? '').trim();
  const company = String(formData.get('company') ?? '').trim() || null;
  const inviteEmail = formData.has('send_invitation')?String(formData.get('invite_email') ?? '').trim():'';

  if (!name) return;

  const admin = createSupabaseAdminClient();

  const briefId=String(formData.get('brief_id')??'');
  const { data: clientRow, error: insertErr } = briefId ? await supabase.rpc('convert_portal_brief',{brief_id:briefId,client_name:name,company_name:company}) : await admin
    .from('clients')
    .insert({ name, company, created_by: user.id })
    .select('id')
    .single();
  if(clientRow?.existing)redirect('/portal/admin/clients/'+clientRow.id);
  revalidatePath('/portal/admin/briefs');
  if (insertErr || !clientRow) {
    throw new Error(insertErr?.message ?? 'Failed to create client');
  }

  // 2) Invite the contact (magic link). Supabase will create the
  //    auth.users row and dispatch an email automatically.
  if (inviteEmail) {
    const origin = await resolvePublicPortalOrigin();
    const inviteRedirectTo = `${origin}/auth/complete?redirect=${encodeURIComponent('/portal')}`;
    const failed=`/portal/admin/clients/${clientRow.id}?err=invite_failed`;
    const {data:existing,error:findError}=await admin.from('profiles').select('id,role').eq('email',inviteEmail.toLowerCase()).maybeSingle();
    if(findError||existing?.role==='admin')redirect(failed);
    const profileId=existing?.id??(await admin.auth.admin.inviteUserByEmail(inviteEmail,{redirectTo:inviteRedirectTo})).data.user?.id;
    if(!profileId)redirect(failed);
    const {error:linkError}=await admin.from('client_members').insert({client_id:clientRow.id,profile_id:profileId});
    if(linkError)redirect(failed);
    if(existing){
      const {error}=await admin.auth.signInWithOtp({email:inviteEmail,options:{shouldCreateUser:false,emailRedirectTo:inviteRedirectTo}});
      if(error)redirect(`/portal/admin/clients/${clientRow.id}?err=resend_failed`);
    }
  }

  revalidatePath('/portal/admin');
  redirect(`/portal/admin/clients/${clientRow.id}${inviteEmail ? '?sent=invited' : ''}`);
}

export default async function NewClientPage({searchParams}:{searchParams:Promise<{brief?:string}>}) {
  const supabase = await createSupabaseServerClient();
  const locale = await getPortalLocale();
  const t = tFactory(locale);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/portal/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, email')
    .eq('id', user.id)
    .maybeSingle();
  if (profile?.role !== 'admin') redirect('/portal');

  const {brief}=await searchParams;
  const lead=brief?(await createSupabaseAdminClient().from('contact_messages').select('id,name,email,message').eq('id',brief).maybeSingle()).data:null;

  return (
    <>
      <PortalHeader
        label={`${t('role.admin')} / ${t('crumb.newClient')}`}
        email={profile.email ?? user.email ?? ''}
        role="admin"
      />

      <Breadcrumb
        trail={[
          { label: t('crumb.clients'), href: '/portal/admin' },
          { label: t('crumb.newClient') },
        ]}
      />

      <div className="mx-auto max-w-xl">
        <h1 className="mb-2 font-display text-[clamp(2rem,4vw,3rem)] font-medium leading-[1.05] tracking-[-0.03em]">
          {t('admin.newClient.title')}
        </h1>
        <p className="mb-10 text-[14px] leading-[1.7] text-[var(--foreground)]/55">
          {t('admin.newClient.subtitle')}
        </p>

        <form action={createClientAction} className="flex flex-col gap-6">
          {lead && <input type="hidden" name="brief_id" value={lead.id}/>}
          <label className="flex flex-col gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/55">
              {t('admin.newClient.name')}
            </span>
            <input
              required
              name="name" defaultValue={lead?.name}
              className="border border-[var(--hairline)] bg-transparent px-4 py-3 text-[14px] outline-none focus:border-[var(--accent)]"
              placeholder={locale === 'ru' ? 'Иван Петров' : 'Alex Petrov'}
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/55">
              {t('admin.newClient.company')}
            </span>
            <input
              name="company"
              className="border border-[var(--hairline)] bg-transparent px-4 py-3 text-[14px] outline-none focus:border-[var(--accent)]"
              placeholder={locale === 'ru' ? 'Название студии' : 'Studio name'}
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/55">
              {t('admin.newClient.contactEmail')}
            </span>
            <input
              type="email"
              name="invite_email" defaultValue={lead?.email}
              className="border border-[var(--hairline)] bg-transparent px-4 py-3 text-[14px] outline-none focus:border-[var(--accent)]"
              placeholder="contact@studio.com"
            />
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--foreground)]/35">
              {locale === 'ru'
                ? 'Приглашение отправится только при включённой галочке ниже.'
                : 'Check the box below to send an invitation.'}
            </span>
          </label>

          {lead&&<>
            <details><summary className="cursor-pointer">{locale==='ru'?'Исходная заявка':'Original brief'}</summary><p className="mt-3 whitespace-pre-wrap text-white/70">{lead.message}</p></details>
          </>}
            <label className="flex gap-2"><input type="checkbox" name="send_invitation"/>{locale==='ru'?'Отправить приглашение на указанный адрес':'Email an invitation'}</label>
          <button
            type="submit"
            className="mt-4 inline-flex items-center justify-center border border-[var(--accent)] bg-[var(--accent)] px-6 py-3 font-mono text-[11px] uppercase tracking-[0.24em] text-[var(--background)]"
          >
            {t('admin.newClient.submit')}
          </button>
        </form>
      </div>
    </>
  );
}
