import { PrismaClient } from '@prisma/client';

// Em dev o Next recarrega módulos a cada edição; sem o cache global cada reload abriria um pool novo.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient({ log: ['error'] });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
