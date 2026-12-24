// Manifesto por paciente: no iPhone, a notificação do site só funciona com a página adicionada à Tela de Início,
// e ela precisa abrir direto no programa dele.
export const dynamic = 'force-dynamic';

export function GET(_: Request, { params }: { params: { token: string } }) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(params.token)) return new Response('Not found', { status: 404 });
  const start = `/p/${params.token}`;
  return Response.json(
    {
      name: 'Meus exercícios',
      short_name: 'Exercícios',
      start_url: start,
      scope: start,
      display: 'standalone',
      background_color: '#F2F4F5',
      theme_color: '#F2F4F5',
      icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
    },
    { headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'no-store' } },
  );
}
