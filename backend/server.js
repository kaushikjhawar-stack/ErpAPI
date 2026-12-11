
require("dotenv").config();

const app = require("./app");
const { getPool, closePool } = require("./config/db");

const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || "0.0.0.0";

let server;
let isShuttingDown = false;

async function startServer() {
  try {
    // Connect to SQL Server before starting the API.
    await getPool();

    console.log("SQL Server connected successfully");

    server = app.listen(PORT, HOST, () => {
      console.log(
        `Manufacturing ERP API listening on http://localhost:${PORT}`
      );
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
    });

    server.on("error", (error) => {
      console.error("HTTP server error:", error.message);
      process.exitCode = 1;
      shutdown();
    });
  } catch (error) {
    console.error("Backend startup failed:", error.message);

    try {
      await closePool();
    } catch (closeError) {
      console.error("Database cleanup failed:", closeError.message);
    }

    process.exit(1);
  }
}

async function shutdown() {
  if (isShuttingDown) return;

  isShuttingDown = true;
  console.log("\nShutting down Manufacturing ERP API...");

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    await closePool();

    console.log("SQL Server connection closed.");
    console.log("ERP API stopped successfully.");

    process.exit(0);
  } catch (error) {
    console.error("Shutdown error:", error.message);
    process.exit(1);
  }
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Promise Rejection:", reason);
  process.exitCode = 1;
  shutdown();
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exitCode = 1;
  shutdown();
});

startServer();
