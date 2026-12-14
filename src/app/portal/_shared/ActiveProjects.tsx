import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { PortalLocale } from '@/lib/portal/i18n';

export default async function ActiveProjects({
  locale,
  clientId,
}: {
  locale: PortalLocale;
  clientId?: string;
}) {
  const db = await createSupabaseServerClient();
  let query = db
    .from('projects')
    .select('id,title,client_id,status,due_date,stages(kind,state,title)')
    .neq('status', 'archived')
    .order('due_date', { nullsFirst: false })
    .limit(8);
  if (clientId) query = query.eq('client_id', clientId);
  const { data, error } = await query;
  const ru = locale === 'ru';
  return (
    <aside className="border border-[var(--hairline)] p-5">
      <h2 className="font-display text-2xl">{ru ? 'В работе' : 'In progress'}</h2>
      {error ? (
        <p>{ru ? 'Не удалось загрузить проекты' : 'Could not load projects'}</p>
      ) : (
        !data?.length && (
          <p className="my-4 text-sm text-white/60">
            {ru ? 'Нет активных проектов' : 'No active projects'}
          </p>
        )
      )}
      {data?.map((project) => {
        const stages = project.stages as { kind: string; state: string; title: string }[];
        const progress = Math.round(
          (100 * stages.filter((s) => s.state === 'approved').length) / (stages.length || 1),
        );
        return (
          <Link
            key={project.id}
            href={`/portal/admin/clients/${project.client_id}/projects/${project.id}`}
            className="block border-b border-[var(--hairline)] py-5 hover:text-[var(--accent)]"
          >
            <span className="break-words">{project.title}</span>
            <span className="my-2 flex justify-between gap-2 font-mono text-xs text-white/70">
              <span>{stages.find((s) => s.kind === project.status)?.title}</span>
              {progress}%
            </span>
            <span className="block h-0.5 bg-white/15">
              <span className="block h-full bg-[var(--accent)]" style={{ width: progress + '%' }} />
            </span>
          </Link>
        );
      })}
      <Link
        className="mt-5 inline-block text-sm text-[var(--accent)]"
        href={clientId ? '/portal/admin/clients/' + clientId : '/portal/admin#projects'}
      >
        {ru ? 'Открыть проекты' : 'Open projects'} →
      </Link>
    </aside>
  );
}
