import { createSupabaseServerClient } from '@/lib/supabase/server';
import RewardWheel from '@/components/portal/RewardWheel';
import CopyButton from './CopyButton';
import { manageReward } from './reward-actions';

export default async function Club({
  clientId,
  project,
  ru,
  admin = false,
}: {
  clientId: string;
  project?: string;
  ru: boolean;
  admin?: boolean;
}) {
  const db = await createSupabaseServerClient();
  const { data: club } = await db
    .from('portal_club')
    .select('code')
    .eq('client_id', clientId)
    .eq('enabled', true)
    .maybeSingle();
  if (!club) return null;
  const [{ count }, { data: history }] = await Promise.all([
    db
      .from('projects')
      .select('id', { count: 'exact', head: true })
      .eq('client_id', clientId)
      .eq('status', 'archived'),
    db
      .from('portal_rewards')
      .select('*')
      .eq('client_id', clientId)
      .order('earned_at', { ascending: false }),
  ]);
  const tier =
    (count ?? 0) >= 5 ? 'Gold' : (count ?? 0) >= 3 ? 'Silver' : (count ?? 0) >= 1 ? 'Bronze' : '';
  const labels = ru
    ? [
        'Раунд правок на этапах 1–4',
        'Скидка 10% на следующий раунд',
        'Консультация 30 минут',
        'Упоминание в шоуриле по согласованию',
        'Скидка 30% на следующий проект',
        'Приоритетная запись',
        'Скидка 50% на текущий проект',
        'Новая попытка на следующем этапе',
      ]
    : [
        'Revision on stages 1–4',
        '10% off next revision',
        '30-minute consultation',
        'Showreel mention by agreement',
        '30% off next project',
        'Priority slot',
        '50% off current project',
        'Try again next stage',
      ];
  const url = 'https://aepovcg.pro/' + (ru ? 'ru' : '') + '?ref=' + club.code + '#brief';
  return (
    <details className="my-6 border border-[var(--hairline)] p-5">
      <summary className="cursor-pointer">
        {ru ? 'Бонусы и рекомендации' : 'Rewards and referrals'} · {tier} {count ?? 0}
      </summary>
      <p className="my-4 text-sm">
        {ru
          ? 'Одна попытка за закрытый этап, не чаще раза в неделю. Бонус действует 90 дней. Применение согласуется с Андреем.'
          : 'One spin per closed stage, up to one per week. Rewards expire in 90 days. Arrange redemption with Andrey.'}
      </p>
      {admin ? (
        <p className="mb-4 font-mono text-xs">{club.code}</p>
      ) : (
        <CopyButton
          value={url}
          label={ru ? 'Скопировать ссылку для друга' : 'Copy referral link'}
          labelCopied={ru ? 'Скопировано' : 'Copied'}
        />
      )}
      {project && !admin && (
        <div className="mt-6">
          <RewardWheel project={project} labels={labels} ru={ru} />
        </div>
      )}
      {history?.map((r) => (
        <div key={r.id} className="mt-3 border-t border-[var(--hairline)] pt-3 text-sm">
          {labels[r.prize]} ·{' '}
          {r.revoked
            ? ru
              ? 'Отозван'
              : 'Revoked'
            : r.redeemed_at
              ? ru
                ? 'Использован'
                : 'Redeemed'
              : (ru ? 'До ' : 'Until ') + r.expires_at.slice(0, 10)}
          {admin && !r.revoked && !r.redeemed_at && r.prize !== 7 && (
            <form action={manageReward} className="flex flex-wrap gap-4 py-2 text-[var(--accent)]">
              <input type="hidden" name="id" value={r.id} />
              <button name="mode" value="redeem" disabled={new Date(r.expires_at) <= new Date()}>
                {ru ? 'Применить' : 'Redeem'}
              </button>
              <button name="mode" value="extend">
                +30 {ru ? 'дней' : 'days'}
              </button>
              <button name="mode" value="revoke">
                {ru ? 'Отозвать' : 'Revoke'}
              </button>
            </form>
          )}
        </div>
      ))}
    </details>
  );
}
