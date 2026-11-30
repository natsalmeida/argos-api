import { env } from './config/env.js';
import { app } from './app.js';
import { prisma } from './lib/prisma.js';

const servidor = app.listen(env.port, () => {
  console.log(`ARGOS API disponível em http://localhost:${env.port}`);
});

async function encerrar() {
  servidor.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
