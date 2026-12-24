import { compare } from 'bcryptjs';
import type { NextAuthOptions, Session } from 'next-auth';
import { getServerSession } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { redirect } from 'next/navigation';

import { db } from './db';

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt', maxAge: 12 * 60 * 60 },
  pages: { signIn: '/login', error: '/login' },
  providers: [
    CredentialsProvider({
      name: 'E-mail e senha',
      credentials: {
        email: { label: 'E-mail', type: 'email' },
        password: { label: 'Senha', type: 'password' },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase() ?? '';
        const password = credentials?.password ?? '';
        if (!email || !password) return null;
        const user = await db.user.findUnique({ where: { email } });
        // Compara mesmo sem usuário para o tempo de resposta não revelar se o e-mail existe.
        const ok = await compare(password, user?.passwordHash ?? DUMMY_HASH);
        if (!user) return null;
        if (user.lockedUntil && user.lockedUntil > new Date()) return null;
        if (!ok) {
          // A cada MAX_FAILED erros seguidos, bloqueia por LOCK_MINUTES: adivinhar a senha fica inviável.
          const { failedLogins } = await db.user.update({
            where: { id: user.id },
            data: { failedLogins: { increment: 1 } },
            select: { failedLogins: true },
          });
          if (failedLogins % MAX_FAILED === 0) {
            await db.user.update({ where: { id: user.id }, data: { lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60000) } });
          }
          return null;
        }
        if (user.failedLogins || user.lockedUntil) {
          await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
        }
        return { id: user.id, name: user.name, email: user.email, sv: user.sessionVersion };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
        token.sv = (user as { sv?: number }).sv ?? 0;
      }
      return token;
    },
    session({ session, token }) {
      return { ...session, uid: token.uid, sv: token.sv };
    },
  },
};

/** Só em desenvolvimento: AUTH_DISABLED=1 no .env abre o app sem login. Em produção a chave é ignorada. */
export const authDisabled = () => process.env.NODE_ENV !== 'production' && process.env.AUTH_DISABLED === '1';

export const MAX_FAILED = 5;
export const LOCK_MINUTES = 15;

const DUMMY_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

/** Barreira real de autorização: toda página e Server Action chama isto.
 * Confere no banco a versão da sessão: depois de trocar a senha, cookies antigos não entram mais. */
export async function requireUser() {
  if (authDisabled()) return { name: 'Modo local', email: '' };
  const session = (await getServerSession(authOptions)) as (Session & { uid?: string; sv?: number }) | null;
  if (!session?.user || !session.uid) redirect('/login');
  const user = await db.user.findUnique({ where: { id: session.uid }, select: { sessionVersion: true } });
  if (!user || user.sessionVersion !== (session.sv ?? 0)) redirect('/login');
  return session.user;
}
