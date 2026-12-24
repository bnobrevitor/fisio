/**
 * Cria (ou troca a senha de) o usuário único.
 * Uso: npm run user:create -- email@exemplo.com "Nome" "senha-forte"
 */
import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

async function main() {
  const [email, name, password] = process.argv.slice(2);
  if (!email || !name || !password) {
    console.error('Uso: npm run user:create -- <email> "<nome>" "<senha>"');
    process.exit(1);
  }
  if (password.length < 10) {
    console.error('Senha precisa ter pelo menos 10 caracteres.');
    process.exit(1);
  }
  const db = new PrismaClient();
  const passwordHash = await hash(password, 12);
  const e = email.trim().toLowerCase();
  await db.user.upsert({
    where: { email: e },
    create: { email: e, name, passwordHash },
    // Trocar a senha derruba as sessões abertas e zera o bloqueio por tentativas.
    update: { name, passwordHash, sessionVersion: { increment: 1 }, failedLogins: 0, lockedUntil: null },
  });
  await db.settings.upsert({ where: { id: 1 }, create: { id: 1, therapistName: name }, update: {} });
  console.log(`Usuário ${e} pronto.`);
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
