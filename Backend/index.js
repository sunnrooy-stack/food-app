const { startServer } = require('./server');

startServer().catch((err) => {
  console.error('[FATAL] Failed to start backend:', err);
  process.exit(1);
});
