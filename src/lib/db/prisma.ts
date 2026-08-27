import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaAvailable: boolean | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

let lastHealthCheck = 0;
let isHealthy = false;

export async function isPrismaAvailable(): Promise<boolean> {
  const now = Date.now();
  // Check health every 30 seconds
  if (now - lastHealthCheck < 30000) {
    return isHealthy;
  }
  
  lastHealthCheck = now;
  try {
    // Quick test query with short timeout
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 1000)),
    ]);
    isHealthy = true;
  } catch {
    isHealthy = false;
  }
  return isHealthy;
}

export default prisma;
