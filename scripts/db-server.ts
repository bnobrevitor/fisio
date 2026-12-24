/**
 * Postgres local sem Docker e sem instalação global.
 *
 * `embedded-postgres` baixa um binário oficial do PostgreSQL 17 na primeira
 * execução e o roda em userland (sem admin). O cluster vive em `.pgdata/`.
 *
 * Uso:
 *   npm run db:start     # sobe e fica em foreground (Ctrl+C para parar)
 *   npm run db:reset     # apaga o cluster inteiro
 *
 * Se você preferir Docker ou um Postgres gerenciado (Neon/Supabase), basta
 * apontar DATABASE_URL para lá e ignorar este script. Veja o README.
 */
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

/**
 * O cluster fica FORA do projeto de propósito.
 *
 * Projetos costumam viver em pastas sincronizadas (OneDrive, Dropbox, iCloud).
 * Um cluster Postgres dentro de uma dessas pastas é sincronizado arquivo a
 * arquivo enquanto o servidor escreve neles — isso gera lentidão e, no pior
 * caso, corrompe o cluster por conflito de lock. Por padrão usamos o diretório
 * de dados local do usuário, que nenhum cliente de sync toca.
 *
 * Sobrescreva com PGDATA_DIR se quiser outro lugar.
 */
const DEFAULT_DATA_DIR = join(
  process.env.LOCALAPPDATA ?? process.env.XDG_DATA_HOME ?? homedir(),
  'fisio-pgdata',
);
const DATA_DIR = resolve(process.env.PGDATA_DIR ?? DEFAULT_DATA_DIR);
const PORT = Number(process.env.PGPORT ?? 5434);
const USER = 'postgres';
const PASSWORD = 'postgres';
const DATABASE = 'fisio';

async function main() {
  if (process.argv.includes('--reset') && existsSync(DATA_DIR)) {
    rmSync(DATA_DIR, { recursive: true, force: true });
    console.log('[db] cluster removido:', DATA_DIR);
    return;
  }

  const isFirstRun = !existsSync(DATA_DIR);

  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: USER,
    password: PASSWORD,
    port: PORT,
    persistent: true,
    // Sem isto, o initdb no Windows herda o locale do sistema e cria o cluster
    // em WIN1252 — acentos e emoji quebrariam na ida/volta pelo Prisma.
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
  });

  if (isFirstRun) {
    console.log('[db] primeira execução: baixando e inicializando o cluster…');
    await pg.initialise();
  }

  await pg.start();
  console.log(`[db] cluster: ${DATA_DIR}`);
  console.log(`[db] postgres ouvindo em localhost:${PORT}`);

  // createDatabase falha se já existir; queremos idempotência.
  try {
    await pg.createDatabase(DATABASE);
    console.log(`[db] database "${DATABASE}" criada`);
  } catch {
    console.log(`[db] database "${DATABASE}" já existe`);
  }

  console.log(
    `[db] DATABASE_URL="postgresql://${USER}:${PASSWORD}@localhost:${PORT}/${DATABASE}?schema=public"`,
  );
  console.log('[db] pronto. Ctrl+C para parar.');

  let stopping = false;
  const shutdown = async () => {
    if (stopping) return;
    stopping = true;
    console.log('\n[db] parando…');
    await pg.stop().catch(() => {});
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  // Mantém o processo vivo.
  await new Promise(() => {});
}

main().catch((err) => {
  console.error('[db] falhou:', err);
  process.exit(1);
});
