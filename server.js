'use strict';

const { createApp } = require('./app');

const app = createApp();
const port = Number(process.env.PORT) || 3000;

const server = app.listen(port, () => {
  console.log(`SafeVault is listening on http://localhost:${port}`);
});

function shutdown() {
  server.close(() => {
    app.locals.db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
