'use client';

/**
 * Floating Telegram pill — fixed bottom-right.
 * Clean typographic glass pill matching site CTAs. Click opens t.me/aepov_2kzz.
 */
export default function TelegramFloat() {
  return (
    <a
      href="https://t.me/aepov_2kzz"
      target="_blank"
      rel="noreferrer"
      aria-label="Telegram"
      data-cursor="hover"
      className="floating-control fixed bottom-6 right-6 z-[60] inline-flex items-center gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--background)]/85 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/85 shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-md transition-colors duration-300 hover:border-[var(--accent)] hover:text-[var(--accent)]"
    >
      <span>Telegram</span>
      <span aria-hidden="true" className="text-[var(--accent)]">
        ↗
      </span>
    </a>
  );
}
