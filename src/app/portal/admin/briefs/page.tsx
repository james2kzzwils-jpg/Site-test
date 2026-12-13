import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase/server';
import { getPortalLocale } from '@/lib/portal/i18n';
import PortalHeader from '../../_shared/PortalHeader';

const path = '/portal/admin/briefs';
const statuses = ['new', 'read', 'archived'] as const;
const pageSize = 20;

async function requireAdmin() {
  const client = await createSupabaseServerClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect('/portal/login');
  const { data } = await client.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (data?.role !== 'admin') redirect('/portal');
  return user;
}

async function changeStatus(form: FormData) {
  'use server';
  await requireAdmin();
  const status = statuses.find(s => s === form.get('status'));
  const id = form.get('id');
  if (!status || typeof id !== 'string') return;
  const { error } = await createSupabaseAdminClient().from('contact_messages')
    .update({ status }).eq('id', id).select('id').single();
  if (error) redirect(path + '?error=1');
  revalidatePath(path);
}

type Params = { status?: string; page?: string; error?: string };

export default async function Briefs({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await requireAdmin();
  const ru = (await getPortalLocale()) === 'ru';
  const labels = ru ? ['Новые', 'Прочитанные', 'Архив'] : ['New', 'Read', 'Archived'];
  const actions = ru ? ['Вернуть в новые', 'Прочитано', 'В архив'] : ['Mark new', 'Mark read', 'Archive'];
  const params = await searchParams;
  const status = statuses.find(s => s === params.status) ?? 'new';
  const page = Math.max(1, Math.min(100000, parseInt(params.page ?? '1', 10) || 1));
  const start = (page - 1) * pageSize;
  const { data, error } = await createSupabaseAdminClient().from('contact_messages')
    .select('id,client_id,created_at,name,email,project_type,message')
    .eq('status', status).order('created_at', { ascending: false }).order('id')
    .range(start, start + pageSize);
  const title = ru ? 'Заявки с сайта' : 'Website briefs';
  const url = (n: number) => `${path}?status=${status}&page=${n}`;
  return (
    <>
      <PortalHeader label={title} email={user.email ?? ''} role="admin" />
      <Link href="/portal/admin">← {ru ? 'Клиенты' : 'Clients'}</Link>
      <h1 className="my-8 text-4xl">{title}</h1>
      <nav className="mb-8 flex flex-wrap gap-5">
        {statuses.map((s, i) => (
          <Link key={s} href={`${path}?status=${s}`} aria-current={s === status ? 'page' : undefined}
            className={s === status ? 'text-[var(--accent)]' : ''}>{labels[i]}</Link>
        ))}
      </nav>
      {params.error && <p role="alert">{ru ? 'Не удалось изменить статус.' : 'Status update failed.'}</p>}
      {error ? <p role="alert">{ru ? 'Заявки временно недоступны.' : 'Briefs unavailable.'}</p>
        : !data?.length && <p>{ru ? 'Здесь пока нет заявок.' : 'No briefs here yet.'}</p>}
      {data?.slice(0, pageSize).map(row => (
        <article key={row.id} className="space-y-4 border-t border-white/20 py-8 [overflow-wrap:anywhere]">
          <p className="text-sm text-white/65">{new Date(row.created_at).toLocaleString(ru ? 'ru-RU' : 'en-GB', { timeZone: 'Europe/Moscow' })} MSK · {row.project_type}</p>
          <h2 className="text-2xl">{row.name}</h2>
          <a className="text-[var(--accent)]" href={`mailto:${encodeURIComponent(row.email)}`}>{row.email}</a>
          <p className="max-w-3xl whitespace-pre-wrap">{row.message}</p>
          <Link className="inline-block py-2 text-[var(--accent)]" href={row.client_id?`/portal/admin/clients/${row.client_id}`:`/portal/admin/clients/new?brief=${row.id}`}>{row.client_id?(ru?'Открыть клиента':'Open client'):ru?'Создать клиента по заявке':'Create client from brief'} →</Link>
          <form action={changeStatus} className="flex flex-wrap gap-3">
            <input type="hidden" name="id" value={row.id} />
            {statuses.map((s,i) => s !== status && (
              <button key={s} name="status" value={s} className="border border-white/30 px-4 py-2 hover:border-[var(--accent)]">{actions[i]}</button>
            ))}
          </form>
        </article>
      ))}
      <div className="flex gap-6">
        {page > 1 && <Link href={url(page-1)}>← {ru ? 'Назад' : 'Previous'}</Link>}
        {data && data.length > pageSize && <Link href={url(page+1)}>{ru ? 'Далее' : 'Next'} →</Link>}
      </div>
    </>
  );
}
