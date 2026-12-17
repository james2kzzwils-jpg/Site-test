'use client';

/**
 * Floating Telegram pill — fixed bottom-right.
 * Bespoke obsidian glass pill with live accent indicator and minimal
 * geometric plane icon. Click opens t.me/aepov_2kzz.
 */
export default function TelegramFloat() {
  return (
    <a
      href="https://t.me/aepov_2kzz"
      target="_blank"
      rel="noreferrer"
      aria-label="Telegram"
      data-cursor="hover"
      className="group floating-control fixed bottom-6 right-6 z-[60] inline-flex items-center gap-2.5 rounded-full border border-[var(--hairline-strong)] bg-[#070707]/90 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--foreground)]/85 shadow-[0_10px_30px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all duration-300 hover:border-[var(--accent)] hover:bg-[#0b0c08] hover:text-[var(--accent)] hover:shadow-[0_0_24px_var(--accent-glow)]"
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] shadow-[0_0_8px_var(--accent-glow)]"
      />
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
      >
        <path
          d="M21 4L2 11.5L9.5 14.5L18 7L12 16L17.5 19.5L21 4Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="hidden sm:inline">Telegram</span>
    </a>
  );
}
