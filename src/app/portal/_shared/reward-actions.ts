'use server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

export async function claimReward(project: string) {
  const db = await createSupabaseServerClient();
  const { data, error } = await db.rpc('claim_stage_reward', { target: project });
  if (error || typeof data !== 'number') return null;
  return data;
}

export async function manageReward(form: FormData) {
  const db = await createSupabaseServerClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return;
  const { data: profile } = await db.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') return;
  const id = String(form.get('id'));
  const action = String(form.get('mode'));
  const { data } = await db.from('portal_rewards').select('expires_at').eq('id', id).single();
  if (!data) return;
  if (action === 'redeem' && Date.parse(data.expires_at) <= Date.now()) return;
  const update =
    action === 'extend'
      ? {
          expires_at: new Date(
            Math.max(Date.now(), Date.parse(data.expires_at)) + 30 * 86400000,
          ).toISOString(),
        }
      : action === 'revoke'
        ? { revoked: true }
        : action === 'redeem'
          ? { redeemed_at: new Date().toISOString() }
          : null;
  if (!update) return;
  const { error } = await db
    .from('portal_rewards')
    .update(update)
    .eq('id', id)
    .eq('revoked', false)
    .is('redeemed_at', null);
  if (error) throw new Error('Reward not saved');
  revalidatePath('/portal', 'layout');
}
