'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { claimReward } from '@/app/portal/_shared/reward-actions';

export default function RewardWheel({
  project,
  labels,
  ru,
}: {
  project: string;
  labels: string[];
  ru: boolean;
}) {
  const wheel = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<number | null | undefined>();
  const router = useRouter();
  async function spin() {
    setPending(true);
    try {
      const slot = await claimReward(project);
      if (slot !== null && wheel.current && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        await wheel.current.animate(
          [{ transform: 'rotate(0deg)' }, { transform: 'rotate(' + (1440 - slot * 45) + 'deg)' }],
          { duration: 2400, easing: 'cubic-bezier(.16,.75,.21,1)', fill: 'forwards' },
        ).finished;
      }
      setResult(slot);
      router.refresh();
    } catch {
      setResult(null);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="grid gap-5 sm:grid-cols-[12rem_1fr]">
      <div aria-hidden="true" className="text-center text-[var(--accent)]">
        ▼
        <div
          ref={wheel}
          className="relative mx-auto size-44 rounded-full border border-[var(--accent)]"
          style={{
            background:
              'repeating-conic-gradient(from -22.5deg,rgba(212,255,0,.12) 0 45deg,transparent 45deg 90deg)',
          }}
        >
          {labels.map((label, i) => (
            <span
              key={label}
              className="absolute top-1/2 left-1/2 font-mono"
              style={{ transform: `translate(-50%,-50%) rotate(${45 * i}deg) translateY(-68px)` }}
            >
              {i + 1}
            </span>
          ))}
        </div>
      </div>
      <div>
        <ol className="list-inside list-decimal text-sm text-white/75">
          {labels.map((name, i) => (
            <li key={name}>
              {name} · {[30, 25, 15, 10, 8, 7, 3, 2][i]}%
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={spin}
          disabled={pending || result != null}
          className="mt-4 bg-[var(--accent)] px-5 py-3 text-black disabled:opacity-60"
        >
          {pending ? '…' : ru ? 'Получить бонус' : 'Claim reward'}
        </button>
        <p role="status">
          {result === null
            ? ru
              ? 'Сейчас нет доступных попыток. Проверьте историю.'
              : 'No spin available. Check your history.'
            : result !== undefined
              ? labels[result]
              : null}
        </p>
      </div>
    </div>
  );
}
