import { Router } from 'express';
import { prisma } from '@/lib/db/prisma';

export const healthRoutes = Router();

healthRoutes.get('/', async (_req, res) => {
  let dbStatus = 'healthy';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    dbStatus = 'offline_using_store';
  }

  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'smart-resort-360-backend',
    database: dbStatus,
    version: '1.0.0',
  });
});
