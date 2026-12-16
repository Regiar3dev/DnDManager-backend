import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import { connectDB } from './config/database';
import { createContainer } from './container';
import { createApp } from './app';
import { SocketEventPublisher } from './modules/event/event.publisher';

async function main() {
  await connectDB();

  const container = createContainer();
  await container.services.ruleSetService.ensureDefaultRuleSystems();

  const server = http.createServer(createApp(container));
  container.publisher.setDelegate(new SocketEventPublisher(server, container.socketSecurity, process.env.CORS_ORIGIN || '*'));

  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
}

main().catch((error) => {
  console.error('No se pudo iniciar el servidor:', error);
  process.exit(1);
});
