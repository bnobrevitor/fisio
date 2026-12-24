/** Destino depois do login: só caminhos deste site. Bloqueia javascript:, outro domínio e //domínio. */
export function safeCallback(raw: string | null, origin: string): string {
  if (!raw) return '/';
  try {
    const u = new URL(raw, origin);
    return u.origin === origin ? u.pathname + u.search + u.hash : '/';
  } catch {
    return '/';
  }
}
