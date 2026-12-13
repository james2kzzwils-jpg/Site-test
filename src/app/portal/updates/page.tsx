import Link from 'next/link';
import { redirect } from 'next/navigation';
import PortalHeader from '../_shared/PortalHeader';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getPortalLocale } from '@/lib/portal/i18n';

const labels = {
  comment_added: ['Комментарий', 'Comment'],
  file_uploaded: ['Новый файл', 'New file'],
  stage_changed: ['Этап изменён', 'Stage updated'],
  approval_requested: ['На согласовании', 'Ready for review'],
  approval_decided: ['Решение по этапу', 'Review decision'],
  nda_signed: ['Соглашение', 'Agreement'],
  project_created: ['Новый проект', 'New project'],
};
async function save(form: FormData) {
  'use server';
  const db = await createSupabaseServerClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect('/portal/login');
  const update = form.has('seen')
    ? { seen_at: String(form.get('seen')) }
    : {
        email_types: Object.keys(labels).filter((key) => form.has(key)),
        locale: await getPortalLocale(),
      };
  const { error } = await db.from('portal_preferences').upsert({ profile_id: user.id, ...update });
  redirect('/portal/updates?result=' + (error ? 'error' : 'saved'));
}
export default async function Updates({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const db = await createSupabaseServerClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect('/portal/login');
  const [
    { data: profile },
    { data: prefs, error },
    { data: events, error: feedError },
    locale,
    { result },
  ] = await Promise.all([
    db.from('profiles').select('role').eq('id', user.id).single(),
    db.from('portal_preferences').select('*').eq('profile_id', user.id).maybeSingle(),
    db
      .from('portal_events')
      .select('id,type,project_id,created_at,projects!inner(title,client_id)')
      .neq('actor_id', user.id)
      .order('created_at', { ascending: false })
      .limit(60),
    getPortalLocale(),
    searchParams,
  ]);
  const ru = locale === 'ru',
    admin = profile?.role === 'admin';
  const feed = (events ?? []) as unknown as {
    id: string;
    type: keyof typeof labels;
    project_id: string;
    created_at: string;
    projects: { title: string; client_id: string };
  }[];
  return (
    <>
      <PortalHeader
        label={ru ? 'Уведомления' : 'Notifications'}
        role={admin ? 'admin' : 'client'}
        email={user.email ?? ''}
      />
      <h1 className="mb-8 font-display text-4xl">{ru ? 'Уведомления' : 'Notifications'}</h1>
      {error || feedError || result === 'error' ? (
        <p role="alert">{ru ? 'Сервис уведомлений недоступен.' : 'Notification service unavailable.'}</p>
      ) : (
        result === 'saved' && (
          <p role="status" className="mb-5 text-[var(--accent)]">
            {ru ? 'Сохранено' : 'Saved'}
          </p>
        )
      )}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <section>
          {!!feed.length && !error && (
            <form action={save}>
              <button
                name="seen"
                value={feed[0].created_at}
                className="mb-4 py-2 text-sm text-[var(--accent)]"
              >
                {ru ? 'Отметить просмотренными' : 'Mark as seen'}
              </button>
            </form>
          )}
          {!feed.length && !feedError && <p>{ru ? 'Пока нет обновлений.' : 'No updates yet.'}</p>}
          {feed.map((e) => (
            <Link
              key={e.id}
              className="block border-t border-[var(--hairline)] py-4 hover:text-[var(--accent)]"
              href={
                admin
                  ? `/portal/admin/clients/${e.projects.client_id}/projects/${e.project_id}`
                  : '/portal/client/' + e.project_id
              }
            >
              <span className="block font-mono text-xs text-white/60">
                {(!prefs?.seen_at || Date.parse(e.created_at) > Date.parse(prefs.seen_at)) && (
                  <span className="text-[var(--accent)]">{ru ? 'Новое' : 'New'} · </span>
                )}
                {new Date(e.created_at).toLocaleString(ru ? 'ru-RU' : 'en-GB', { timeZone: 'UTC' })} UTC
              </span>
              <span className="mt-2 block break-words">
                {e.projects.title} · {labels[e.type]?.[ru ? 0 : 1]}
              </span>
            </Link>
          ))}
        </section>
        <form action={save} className="border border-[var(--hairline)] p-5">
          <h2 className="mb-3 text-xl">{ru ? 'Письма на почту' : 'Email preferences'}</h2>
          <p className="mb-4 text-sm text-white/65">
            {ru
              ? 'По умолчанию выключены. Письма содержат ссылку на проект без текста переписки.'
              : 'Off by default. Emails link to the project and omit private comments.'}
          </p>
          {Object.entries(labels).map(([key, text]) => (
            <label key={key} className="flex gap-3 py-2">
              <input
                type="checkbox"
                className="accent-[var(--accent)]"
                name={key}
                defaultChecked={prefs?.email_types?.includes(key)}
              />
              {text[ru ? 0 : 1]}
            </label>
          ))}
          <button
            disabled={!!error}
            className="mt-4 w-full bg-[var(--accent)] p-3 text-black disabled:opacity-40"
          >
            {ru ? 'Сохранить' : 'Save'}
          </button>
        </form>
      </div>
    </>
  );
}
