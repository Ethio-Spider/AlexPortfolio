import { app, closeAppResources } from './app.js';
import { env } from './config/env.js';
import { prisma } from './database/prisma.js';

const server = app.listen(env.port, () => {
  console.info(`Portfolio API listening on port ${env.port}.`);
});

async function shutdown(signal: string) {
  console.info(`Received ${signal}; shutting down portfolio API.`);
  server.close(async (error) => {
    if (error) {
      console.error('API server shutdown failed.', error);
      process.exitCode = 1;
    }
    await Promise.all([prisma.$disconnect(), closeAppResources()]);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
