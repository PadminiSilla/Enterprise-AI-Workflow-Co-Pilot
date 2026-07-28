import { PrismaClient } from '@prisma/client';
import logger from './logger';

let prisma: PrismaClient | null = null;

export type DynamicPrismaClient = PrismaClient & Record<string, any>;

export function getPrismaClient(): DynamicPrismaClient {
  if (!prisma) {
    prisma = new PrismaClient();
    
    prisma.$connect().catch((err) => {
      logger.error({ error: err }, 'Failed to connect to database');
      process.exit(1);
    });
  }

  return prisma as DynamicPrismaClient;
}

export async function disconnectPrisma(): Promise<void> {
  if (prisma) {
    await prisma.$disconnect();
    prisma = null;
  }
}

export type { PrismaClient };
