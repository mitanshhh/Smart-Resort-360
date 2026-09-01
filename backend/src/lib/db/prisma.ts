import { PrismaClient } from '@prisma/client';
import { Pool, neonConfig } from '@neondatabase/serverless';
import { PrismaNeon } from '@prisma/adapter-neon';
// @ts-ignore
import ws from 'ws';

neonConfig.webSocketConstructor = ws;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaAvailable: boolean | undefined;
};

function getPrismaClient(): PrismaClient {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;

  const dbUrl = process.env.DATABASE_URL || '';
  let client: PrismaClient;

  if (dbUrl && (dbUrl.includes('neon.tech') || dbUrl.includes('postgresql'))) {
    try {
      const pool = new Pool({ connectionString: dbUrl });
      const adapter = new PrismaNeon(pool as any);
      client = new PrismaClient({
        adapter: adapter as any,
        log: [],
      });
    } catch {
      client = new PrismaClient({ log: [] });
    }
  } else {
    client = new PrismaClient({ log: [] });
  }

  if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = client;
  return client;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    return (getPrismaClient() as any)[prop];
  },
});

let lastHealthCheck = 0;
let isHealthy = false;
let engineFailed = false;

export async function isPrismaAvailable(): Promise<boolean> {
  if (process.env.SKIP_PRISMA === 'true' || process.env.NODE_ENV === 'test' || !process.env.DATABASE_URL) {
    return false;
  }

  if (engineFailed) {
    return false;
  }

  const now = Date.now();
  if (now - lastHealthCheck < 60000 && lastHealthCheck !== 0) {
    return isHealthy;
  }
  
  lastHealthCheck = now;
  try {
    const testPromise = new Promise<boolean>((resolve) => {
      try {
        prisma.$queryRaw`SELECT 1`
          .then(() => resolve(true))
          .catch((err: any) => {
            const msg = String(err?.message || err || '');
            if (msg.includes('Win32 application') || msg.includes('query_engine') || msg.includes('system requirements')) {
              engineFailed = true;
            }
            resolve(false);
          });
      } catch (err: any) {
        const msg = String(err?.message || err || '');
        if (msg.includes('Win32 application') || msg.includes('query_engine') || msg.includes('system requirements')) {
          engineFailed = true;
        }
        resolve(false);
      }
    });
    
    const timeoutPromise = new Promise<boolean>((resolve) => {
      setTimeout(() => resolve(false), 500);
    });

    isHealthy = await Promise.race([testPromise, timeoutPromise]);
    if (!isHealthy && engineFailed) {
      console.log('[Prisma] Native query engine incompatible on current architecture. In-memory store activated.');
    }
  } catch {
    isHealthy = false;
  }
  return isHealthy;
}

export default prisma;

