import { loadConfig } from './infrastructure/config.js';
import { buildServer } from './infrastructure/server.js';

async function main() {
  const config = loadConfig();
  const server = await buildServer(config);

  const shutdown = async (signal: string) => {
    server.log.info(`Received ${signal}. Shutting down gracefully...`);
    try {
      await server.close();
      server.log.info('Server stopped successfully.');
      process.exit(0);
    } catch (err) {
      server.log.error(err, 'Error during shutdown');
      process.exit(1);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  try {
    await server.listen({ port: config.PORT, host: config.HOST });
    server.log.info(`OpenStock API listening on http://${config.HOST}:${config.PORT}`);
  } catch (err) {
    server.log.error(err, 'Failed to start server');
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
