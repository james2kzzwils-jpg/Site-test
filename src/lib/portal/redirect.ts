// Authentication always returns to a portal route on the configured origin.
export function normalizeRedirectPath(value: string | null) {
  if (!value || !/^\/portal(?:[/?#]|$)/.test(value)) return '/portal';
  const url = new URL(value, 'https://portal.invalid');
  return /^\/portal(?:\/|$)/.test(url.pathname) ? url.pathname + url.search + url.hash : '/portal';
}
