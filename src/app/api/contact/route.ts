import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';

// Report success only after persistence. Email notification is best effort.
function unavailable() {
  return NextResponse.json({ error: 'unavailable' }, { status: 503 });
}

const MAX_PER_IP_PER_DAY = 3;
const MAX_FIELD_LENGTH = 5000;

interface ContactPayload {
  name?: unknown;
  email?: unknown;
  project_type?: unknown;
  message?: unknown;
}

function getClientIp(request: NextRequest): string | null {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) {
    // x-forwarded-for is a comma-separated list (client, proxy1, …).
    // The leftmost entry is the original client.
    const first = fwd.split(',')[0]?.trim();
    if (first) return first;
  }
  const real = request.headers.get('x-real-ip');
  if (real) return real.trim();
  return null;
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

export async function POST(request: NextRequest) {
  let payload: ContactPayload;
  try {
    payload = (await request.json()) as ContactPayload;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  if (!payload || typeof payload !== 'object') {
    return NextResponse.json({ error: 'validation' }, { status: 400 });
  }
  const name = isNonEmptyString(payload.name) ? payload.name.trim() : '';
  const email = isNonEmptyString(payload.email) ? payload.email.trim() : '';
  const message = isNonEmptyString(payload.message) ? payload.message.trim() : '';
  const projectType = isNonEmptyString(payload.project_type) ? payload.project_type.trim() : null;
  if (!name || name.length > 120 || !message || message.length > MAX_FIELD_LENGTH ||
      email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      (projectType && projectType.length > 120) || /[\r\n]/.test(name + (projectType ?? ''))) {
    return NextResponse.json({ error: 'validation' }, { status: 400 });
  }

  const ip = getClientIp(request);
  const userAgent = request.headers.get('user-agent')?.slice(0, 1000) ?? null;

  let supabase;
  try {
    supabase = createSupabaseAdminClient();
  } catch {
    return unavailable();
  }

  // Per-IP rate-limit: count submissions from this IP in the last 24h.
  if (ip) {
    const twentyFourHoursAgo = new Date(
      Date.now() - 24 * 60 * 60 * 1000
    ).toISOString();
    const { count, error: countErr } = await supabase
      .from('contact_messages')
      .select('*', { count: 'exact', head: true })
      .eq('ip_address', ip)
      .gte('created_at', twentyFourHoursAgo);

    if (countErr || count === null) return unavailable();
    if (count >= MAX_PER_IP_PER_DAY) {
      return NextResponse.json(
        { error: 'rate_limited' },
        { status: 429 }
      );
    }
  }

  const { error: insertErr } = await supabase
    .from('contact_messages')
    .insert({
      name,
      email,
      project_type: projectType,
      message,
      ip_address: ip,
      user_agent: userAgent,
    });

  if (insertErr) return unavailable();

  const resendKey = process.env.RESEND_API_KEY;
  const inboxTo = process.env.CONTACT_INBOX_EMAIL ?? 'cggeneralistandrey@gmail.com';
  if (resendKey) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        signal: AbortSignal.timeout(4000),
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          // Resend allows sending from `onboarding@resend.dev` to any
          // address registered as the account owner without domain
          // verification. Once a custom domain is verified we'll flip
          // the `from` over via CONTACT_FROM_EMAIL.
          from: process.env.CONTACT_FROM_EMAIL ?? 'EPOV Creative Labs <onboarding@resend.dev>',
          to: [inboxTo],
          reply_to: email,
          subject: `New enquiry · ${name}${projectType ? ` · ${projectType}` : ''}`,
          text: [
            `Name: ${name}`,
            `Email: ${email}`,
            projectType ? `Type: ${projectType}` : null,
            '',
            message,
          ]
            .filter(Boolean)
            .join('\n'),
        }),
      });
      if (!response.ok) console.error('[contact] notification failed', response.status);
    } catch {
      console.error('[contact] notification unavailable');
    }
  }

  return NextResponse.json({ ok: true, persisted: true });
}
