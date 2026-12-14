// Run from cron with a server-only environment. No message bodies or attachments leave the portal.
import { createClient } from '@supabase/supabase-js';
const env = process.env;
for (const key of [
  'PORTAL_PUBLIC_URL',
  'NEXT_PUBLIC_SUPABASE_URL',
  'SUPABASE_SECRET_KEY',
  'RESEND_API_KEY',
  'CONTACT_FROM_EMAIL',
]) {
  if (!env[key]) throw new Error('Missing ' + key);
}
const origin = new URL(env.PORTAL_PUBLIC_URL);
if (origin.protocol !== 'https:') throw new Error('HTTPS required');
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
function checked({ data, error }) {
  if (error) throw new Error(error.code);
  return data;
}
const jobs = checked(
  await db
    .from('portal_mail')
    .select('*')
    .lt('attempts', 6)
    .lte('retry_at', new Date().toISOString())
    .order('retry_at')
    .limit(30),
);
for (const job of jobs) {
  const match = { event_id: job.event_id, recipient: job.recipient };
  const claim = checked(
    await db
      .from('portal_mail')
      .update({
        attempts: job.attempts + 1,
        retry_at: new Date(Date.now() + 120000 * 2 ** job.attempts).toISOString(),
      })
      .match({ ...match, attempts: job.attempts })
      .select(),
  );
  if (!claim.length) continue;
  try {
    const event = checked(
      await db
        .from('portal_events')
        .select('type,project_id,projects!inner(client_id)')
        .eq('id', job.event_id)
        .maybeSingle(),
    );
    const pref = checked(
      await db
        .from('portal_preferences')
        .select('locale,email_types')
        .eq('profile_id', job.recipient)
        .maybeSingle(),
    );
    if (event && pref?.email_types.includes(event.type)) {
      const profile = checked(await db.from('profiles').select('role').eq('id', job.recipient).single());
      const admin = profile.role === 'admin';
      const client = event.projects.client_id;
      if (
        admin ||
        checked(
          await db
            .from('client_members')
            .select('profile_id')
            .match({ client_id: client, profile_id: job.recipient })
            .maybeSingle(),
        )
      ) {
        const {
          data: { user },
          error,
        } = await db.auth.admin.getUserById(job.recipient);
        if (error || !user?.email_confirmed_at || !user.email) throw new Error('unverified');
        const url = new URL(
          (admin ? '/portal/admin/clients/' + client + '/projects/' : '/portal/client/') +
            event.project_id,
          origin,
        );
        const ru = pref.locale === 'ru';
        const subjects = {
          comment_added: ['Новый комментарий', 'New comment'],
          file_uploaded: ['Новый файл', 'New file'],
          approval_requested: ['Этап ждёт согласования', 'Stage ready for review'],
          approval_decided: ['Решение по этапу', 'Stage reviewed'],
        };
        const subject = (subjects[event.type] ?? ['Обновление проекта', 'Project update'])[ru ? 0 : 1];
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          signal: AbortSignal.timeout(12000),
          headers: {
            Authorization: 'Bearer ' + env.RESEND_API_KEY,
            'Content-Type': 'application/json',
            'Idempotency-Key': job.event_id + '-' + job.recipient,
          },
          body: JSON.stringify({
            from: env.CONTACT_FROM_EMAIL,
            to: user.email,
            subject,
            text:
              subject +
              '\n' +
              url.href +
              '\n\n' +
              (ru ? 'Настройки уведомлений' : 'Notification settings') +
              '\n' +
              origin.origin +
              '/portal/updates',
          }),
        });
        if (!response.ok) throw new Error('delivery failed');
      }
    }
    checked(await db.from('portal_mail').delete().match(match));
  } catch {
    console.error('Portal mail failed, attempt', job.attempts + 1);
    process.exitCode = 1;
  }
}
