'use client';

import { useState, type FormEvent } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

interface LoginFormProps {
  redirectTo: string;ru:boolean;
  initialError?: string;
}

// Magic-link form. Submits the email to Supabase, which dispatches an
// OTP email. The completion page handles both query-param and URL-hash
// auth payloads before redirecting into the portal.
export default function LoginForm({ ru,redirectTo, initialError }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const callback = new URL('/auth/complete', window.location.origin);
      callback.searchParams.set('redirect', redirectTo);
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {shouldCreateUser:false, emailRedirectTo: callback.toString() },
      });
      if (authError) throw authError;
      setSent(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected error';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-sm border border-[var(--hairline)] p-6">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.24em] text-[var(--accent)]">
          ◆ {ru?'Проверьте почту':'Check your email'}
        </p>
        <p className="text-[14px] leading-[1.7] text-[var(--foreground)]/70">
          {ru?'Откройте последнее письмо на адресе ':'Open the latest email sent to '}{email}
          <button className="mt-4 block text-[var(--accent)]" onClick={()=>setSent(false)}>{ru?'Изменить адрес или повторить':'Edit address or retry'}</button>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--foreground)]/55">
          Email
        </span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="border border-[var(--hairline)] bg-transparent px-4 py-3 text-[14px] outline-none focus:border-[var(--accent)]"
          placeholder="you@studio.com"
        />
      </label>
      {error ? (
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#ff6363]">
          {ru?'Не удалось войти. Проверьте адрес и запросите новую ссылку.':error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={submitting}
        className="mt-2 inline-flex items-center justify-center gap-2 border border-[var(--accent)] bg-[var(--accent)] px-6 py-3 font-mono text-[11px] uppercase tracking-[0.24em] text-[var(--background)] transition-opacity disabled:opacity-50"
      >
        {submitting ? (ru?'Отправка…':'Sending…') : ru?'Получить ссылку':'Send magic link'}
      </button>
    </form>
  );
}
