export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="space-y-6 py-6 motion-safe:animate-pulse">
      <span className="font-mono text-xs text-[var(--accent)]">◆ EPOV PORTAL</span>
      <div className="h-10 w-3/5 bg-white/10" />
      {[1, 2, 3].map((i) => (
        <div className="h-20 border border-[var(--hairline)]" key={i} />
      ))}
    </div>
  );
}
