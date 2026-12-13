import { createSupabaseServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { StageRow } from '@/lib/portal/stages';
import type { ThreadRound } from './StageThread';

function amount(value: number) {
  return (value / 100).toFixed(2);
}
async function save(form: FormData) {
  'use server';
  const db = await createSupabaseServerClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect('/portal/login');
  const { data: profile } = await db.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') redirect('/portal');
  const target = String(form.get('project'));
  const { data: project } = await db.from('projects').select('client_id').eq('id', target).single();
  if (!project) redirect('/portal/admin');
  const path = `/portal/admin/clients/${project.client_id}/projects/${target}`;
  const field = (key: string) => String(form.get(key) ?? '').trim();
  const cents = (key: string) => Math.round(Number(field(key)) * 100);
  const lines = form.getAll('stage').map((id) => ({
    id,
    minutes: Number(field('minutes' + id)),
    fee: cents('fee' + id),
    rate: cents('rate' + id),
    rounds: form.getAll('round' + id).map((r) => ({ id: r, paid: form.has('charge' + r) })),
  }));
  const details = {
    link: field('link'),
    expires: field('expires'),
    ref: field('ref'),
    paid: cents('paid'),
    share: form.has('share'),
  };
  if (details.link && (!URL.canParse(details.link) || new URL(details.link).protocol !== 'https:'))
    redirect(path + '?statement=invalid#statement');
  const { data, error } = await db.rpc('save_project_statement', { target, lines, details });
  revalidatePath(path);
  revalidatePath('/portal/client/' + target);
  redirect(path + '?statement=' + (error || !data ? 'failed' : 'saved') + '#statement');
}

export async function Delivery({ id, ru }: { id: string; ru: boolean }) {
  const db = await createSupabaseServerClient();
  const { data: d } = await db
    .from('project_delivery')
    .select('*')
    .eq('project_id', id)
    .not('published_at', 'is', null)
    .maybeSingle();
  if (!d || (d.expires_on && d.expires_on < new Date().toISOString().slice(0, 10))) return null;
  const balance = d.invoice_cents - d.paid_cents;
  return (
    <section className="mb-6 grid gap-3 border border-[var(--accent)] p-5">
      <h2 className="font-display text-2xl">{ru ? 'Материалы и оплата' : 'Files and payment'}</h2>
      {d.link?.startsWith('https://') && (
        <a className="text-[var(--accent)]" href={d.link} target="_blank" rel="noreferrer">
          {ru ? 'Открыть финальные файлы' : 'Open delivery'} ↗
        </a>
      )}
      {d.expires_on && (
        <p>
          {ru ? 'Сохраните копию до' : 'Save a copy by'} {d.expires_on}
        </p>
      )}
      {(d.invoice_ref || d.invoice_cents > 0) && (
        <p>
          {d.invoice_ref} · {amount(d.invoice_cents)} {d.currency} · {ru ? 'Оплачено' : 'Paid'}{' '}
          {amount(d.paid_cents)} · {ru ? 'Остаток' : 'Balance'} {amount(Math.max(0, balance))}
        </p>
      )}
      <p className="text-sm text-white/65">
        {ru
          ? 'Для следующего проекта отправьте ссылку на эту работу вместе с новым брифом.'
          : 'For a follow-up, include this project link with your new brief.'}
      </p>
      <a href={ru ? 'https://aepovcg.pro/ru#brief' : 'https://aepovcg.pro/#brief'}>
        {ru ? 'Начать новый проект' : 'Start another project'} →
      </a>
    </section>
  );
}

export default async function Statement({
  id,
  ru,
  stages,
  threads,
  currency,
  canShare,
  result,
}: {
  id: string;
  ru: boolean;
  stages: StageRow[];
  threads: Record<string, ThreadRound[]>;
  currency: string;
  canShare: boolean;
  result?: string;
}) {
  const db = await createSupabaseServerClient();
  const [costs, delivery] = await Promise.all([
    db
      .from('stage_costs')
      .select('*')
      .in(
        'stage_id',
        stages.map((s) => s.id),
      ),
    db.from('project_delivery').select('*').eq('project_id', id).maybeSingle(),
  ]);
  if (costs.error || delivery.error)
    return (
      <p className="my-4 text-sm">
        {ru
          ? 'Расчёты недоступны. Проверьте миграцию 0009.'
          : 'Billing unavailable. Check migration 0009.'}
      </p>
    );
  const d = delivery.data;
  const rows = stages.map((stage) => {
    const cost = costs.data.find((c) => c.stage_id === stage.id);
    const rounds = threads[stage.id] ?? [];
    const paid = rounds.filter((r) => r.billable).length;
    return {
      stage,
      cost,
      rounds,
      paid,
      total: (cost?.fee_cents ?? 0) + paid * (cost?.revision_cents ?? 0),
    };
  });
  const total = rows.reduce((a, r) => a + r.total, 0);
  const minutes = rows.reduce((a, r) => a + (r.cost?.minutes ?? 0), 0);
  const input = 'mt-1 block w-full min-w-0 border border-[var(--hairline)] bg-transparent p-2 text-base';
  return (
    <details id="statement" open={!!result} className="my-6 border border-[var(--hairline)] p-5">
      <summary className="cursor-pointer text-base">
        {ru ? 'Расчёт и выдача' : 'Billing and delivery'} · {minutes} {ru ? 'мин' : 'min'} ·{' '}
        {rows.reduce((a, r) => a + r.paid, 0)} {ru ? 'платных раундов' : 'paid rounds'} · {amount(total)}{' '}
        {currency} · {ru ? 'Остаток' : 'Due'} {amount(Math.max(0, total - (d?.paid_cents ?? 0)))}
      </summary>
      {result && (
        <p role="status" className="my-4 text-[var(--accent)]">
          {result === 'saved'
            ? ru
              ? 'Сохранено'
              : 'Saved'
            : ru
              ? 'Не сохранено. Проверьте значения и HTTPS-ссылку.'
              : 'Not saved. Check values and HTTPS link.'}
        </p>
      )}
      <form action={save} className="mt-5 grid gap-4 text-sm">
        <input type="hidden" name="project" value={id} />
        <p className="text-white/70">
          {ru
            ? 'Стоимость этапов плюс оплачиваемые раунды. Бюджет проекта повторно не прибавляется. Минуты видны только вам. Суммы пересчитываются при сохранении.'
            : 'Stage fees plus chargeable revisions. Project budget is not added twice. Time stays private. Save to recalculate.'}
        </p>
        {rows.map(({ stage: s, cost, rounds, total }) => (
          <fieldset key={s.id} className="grid min-w-0 gap-3 border-t border-[var(--hairline)] pt-3">
            <legend className="pr-3">
              {s.title} · {amount(total)} {currency}
            </legend>
            <input type="hidden" name="stage" value={s.id} />
            <div className="grid gap-3 sm:grid-cols-3">
              <label>
                {ru ? 'Минуты' : 'Minutes'}
                <input
                  className={input}
                  name={'minutes' + s.id}
                  type="number"
                  min="0"
                  max="999999"
                  defaultValue={cost?.minutes ?? 0}
                />
              </label>
              <label>
                {ru ? 'За этап' : 'Base fee'}
                <input
                  className={input}
                  name={'fee' + s.id}
                  type="number"
                  step=".01"
                  min="0"
                  defaultValue={amount(cost?.fee_cents ?? 0)}
                />
              </label>
              <label>
                {ru ? 'За раунд' : 'Revision rate'}
                <input
                  className={input}
                  name={'rate' + s.id}
                  type="number"
                  step=".01"
                  min="0"
                  defaultValue={amount(cost?.revision_cents ?? 0)}
                />
              </label>
            </div>
            {rounds.map((r) => (
              <label key={r.id} className="flex items-center gap-2">
                <input type="hidden" name={'round' + s.id} value={r.id} />
                <input type="checkbox" name={'charge' + r.id} defaultChecked={r.billable} />
                {ru ? 'Включить в счёт раунд' : 'Charge round'} {r.index}
              </label>
            ))}
          </fieldset>
        ))}
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            {ru ? 'Номер счёта' : 'Invoice reference'}
            <input className={input} maxLength={100} name="ref" defaultValue={d?.invoice_ref ?? ''} />
          </label>
          <label>
            {ru ? 'Оплачено' : 'Paid'} ({currency})
            <input
              className={input}
              type="number"
              step=".01"
              min="0"
              name="paid"
              defaultValue={amount(d?.paid_cents ?? 0)}
            />
          </label>
          <label>
            {ru ? 'Ссылка на файлы' : 'File link'}
            <input
              type="url"
              pattern="https://.+"
              className={input}
              name="link"
              defaultValue={d?.link ?? ''}
            />
          </label>
          <label>
            {ru ? 'Показывать в портале до' : 'Show in portal until'}
            <input type="date" className={input} name="expires" defaultValue={d?.expires_on ?? ''} />
          </label>
        </div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="share"
            disabled={!canShare}
            defaultChecked={canShare && !!d?.published_at}
          />
          {ru
            ? 'Показать клиенту ссылку, сумму и оплату (финал или архив)'
            : 'Share link, total and payment with client (final or archived)'}
        </label>
        <p className="text-white/65">
          {ru
            ? 'Срок действия самой ссылки настройте в хранилище. Портал не списывает деньги.'
            : 'Set link expiration in your storage provider too. No automatic charges.'}
        </p>
        <button className="justify-self-start bg-[var(--accent)] px-5 py-3 text-black">
          {ru ? 'Сохранить расчёт' : 'Save statement'}
        </button>
      </form>
    </details>
  );
}
