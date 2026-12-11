
import 'dotenv/config';
import app from './app.js';
import { getPool, closePool } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '127.0.0.1';

let server;
let isShuttingDown = false;
let databaseConnected = false;

async function connectDatabase() {
  try {
    await getPool();

    databaseConnected = true;
    console.log('SQL Server connected successfully');

    return true;
  } catch (error) {
    databaseConnected = false;

    console.error('SQL Server connection failed:', error.message);
    console.error('ERP API is running, but database operations may fail.');

    return false;
  }
}

function startHttpServer() {
  return new Promise((resolve, reject) => {
    server = app.listen(PORT, HOST);

    server.once('listening', () => {
      console.log('--------------------------------------');
      console.log('Manufacturing ERP Backend Started');
      console.log(`API: http://${HOST}:${PORT}`);
      console.log(`Health: http://${HOST}:${PORT}/api/health`);
      console.log('--------------------------------------');

      resolve();
    });

    server.once('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use.`);
        console.error('Stop the other backend process before restarting.');
      } else {
        console.error('HTTP server startup failed:', error.message);
      }

      reject(error);
    });
  });
}

async function startServer() {
  try {
    // Start API first so frontend can reach the backend.
    await startHttpServer();

    // Connect to SQL Server after HTTP startup.
    await connectDatabase();

  } catch (error) {
    console.error('Backend startup failed:', error.message);
    process.exitCode = 1;
  }
}

async function shutdown(signal) {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log(`\n${signal} received. Shutting down ERP API...`);

  try {
    if (server?.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    await closePool();

    console.log('ERP API shutdown completed.');
    process.exit(0);
  } catch (error) {
    console.error('Shutdown failed:', error.message);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  shutdown('UNCAUGHT_EXCEPTION');
});

startServer();
