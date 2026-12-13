// Read-only preflight. Do not print credentials or message contents.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { discoverEvent } from '../src/lib/calendly.ts';
import nextEnv from '@next/env';

nextEnv.loadEnvConfig(process.cwd(), false);
const env = process.env;
function check(name, ok) {
  console.log(ok ? 'OK' : 'MISSING / FAILED', name);
  if (!ok) process.exitCode = 1;
}
async function probe(url, headers) {
  try {
    return await fetch(url, { headers, signal: AbortSignal.timeout(8000), redirect: 'error' });
  } catch {
    return null;
  }
}

check('FFmpeg', spawnSync('ffmpeg', ['-version']).status === 0);
check('Next.js build', existsSync('.next/BUILD_ID'));
const { NEXT_PUBLIC_SUPABASE_URL: base, SUPABASE_SECRET_KEY: key } = env;
const configured = Boolean(base && key && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
check('Supabase configuration', configured);
if (configured) {
  const headers = { apikey: key };
  if (!key.startsWith('sb_secret_')) headers.Authorization = 'Bearer ' + key;
  const res = await probe(base + '/rest/v1/contact_messages?select=id,status,created_at,ip_address,name,email,message,project_type,user_agent&limit=0', headers);
  check('contact_messages columns (read only)', res?.ok);
}
const expected = JSON.parse(readFileSync('src/i18n/en.json', 'utf8')).contact.info.calendly;
const token = env.CALENDLY_TOKEN;
const event = env.CALENDLY_EVENT_TYPE_URI || (token && await discoverEvent(token, expected).catch(() => ''));
const valid = Boolean(token && /^https:\/\/api\.calendly\.com\/event_types\/[a-zA-Z0-9_-]+$/.test(event));
check('Calendly live mode', valid);
if (valid) {
  const headers = { Authorization: 'Bearer ' + token };
  const res = await probe(event, headers);
  const info = res?.ok && (await res.json()).resource;
  check('Calendly active event and booking page', info?.active && info.scheduling_url === expected);
  const url = new URL('https://api.calendly.com/event_type_available_times');
  url.searchParams.set('event_type', event);
  url.searchParams.set('start_time', new Date(Date.now() + 14 * 86400000).toISOString());
  url.searchParams.set('end_time', new Date(Date.now() + 15 * 86400000).toISOString());
  const times = await probe(url, headers);
  check('Calendly availability access', times?.ok && Array.isArray((await times.json()).collection));
}
if (env.RESEND_API_KEY) check('Resend addresses', env.CONTACT_INBOX_EMAIL && env.CONTACT_FROM_EMAIL);
else console.log('Optional email notifications disabled');
