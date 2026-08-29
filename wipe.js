const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function cleanAll() {
  console.log('1. Cleaning resort_db.json...');
  const dbPath = path.join(process.cwd(), 'data', 'resort_db.json');
  if (fs.existsSync(dbPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
      data.requests = [];
      data.conversations = [];
      data.messages = [];
      data.sessions = [];
      data.auditLogs = [];
      fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
      console.log('✓ resort_db.json cleared 100%!');
    } catch(e) {
      console.error('Error clearing resort_db.json:', e);
    }
  }

  console.log('2. Cleaning Prisma database tables...');
  try {
    await prisma.chatMessage.deleteMany({});
    await prisma.chatConversation.deleteMany({});
    await prisma.serviceRequest.deleteMany({});
    await prisma.guestSession.deleteMany({});
    await prisma.auditLog.deleteMany({});
    console.log('✓ Prisma DB tables wiped 100% clean!');
  } catch(e) {
    console.warn('Prisma wipe notice:', e.message);
  }

  await prisma.$disconnect().catch(() => {});
  console.log('ALL DATABASES WIPED CLEAN!');
}

cleanAll();
