// Conveniência de UX; a segurança está em requireUser() em cada página/action.
import { NextResponse } from 'next/server';
import { withAuth } from 'next-auth/middleware';

const guarded = withAuth({});

export default function middleware(req: Parameters<typeof guarded>[0], ev: Parameters<typeof guarded>[1]) {
  // Mesma regra de authDisabled() em lib/auth.ts (não importável aqui: o middleware roda no edge).
  if (process.env.NODE_ENV !== 'production' && process.env.AUTH_DISABLED === '1') return NextResponse.next();
  return guarded(req, ev);
}

export const config = {
  matcher: ['/((?!login|api/auth|api/lembretes|p/|agendar|_next|favicon.ico|sw.js|icon.svg).*)'],
};
