'use client';
import { useActionState } from 'react';
import CopyButton from './CopyButton';

export default function MemberLink({
  action,
  client,
  email,
  ru,
}: {
  action: (previous: string | null, form: FormData) => Promise<string | null>;
  client: string;
  email: string;
  ru: boolean;
}) {
  const [result, generate, pending] = useActionState(action, null);
  return (
    <form action={generate} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="client_id" value={client} />
      <input type="hidden" name="email" value={email} />
      <button disabled={pending} className="border border-[var(--hairline)] px-3 py-2 text-xs">
        {pending ? '…' : ru ? 'Создать ссылку входа' : 'Create sign-in link'}
      </button>
      {result === '' && <p role="alert">{ru ? 'Не удалось создать ссылку' : 'Link unavailable'}</p>}
      {result && (
        <>
          <CopyButton
            value={result}
            label={ru ? 'Скопировать' : 'Copy'}
            labelCopied={ru ? 'Скопировано' : 'Copied'}
          />
          <span className="text-xs text-white/70">
            {ru
              ? 'Одноразовая ссылка. Только для указанного участника.'
              : 'One-time link. Only share with this member.'}
          </span>
        </>
      )}
    </form>
  );
}
