
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { getPool } from './config/db.js';

// Route imports
import masterRoutes from './routes/masterRoutes.js';
import machineOperatorRoutes from './routes/machineOperatorRoutes.js';
import labourRoutes from './routes/labourRoutes.js';
import locationRoutes from './routes/locationRoutes.js';
import currencyRoutes from './routes/currencyRoutes.js';
import taxRoutes from './routes/taxRoutes.js';
import costingRoutes from './routes/costingRoutes.js';

const app = express();

// --------------------------------------------------
// APP CONFIGURATION
// --------------------------------------------------

app.disable('x-powered-by');

app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header.
      // Examples: Postman and local server-to-server requests.
      if (!origin) {
        return callback(null, true);
      }

      const allowedOrigins = (
        process.env.FRONTEND_URLS ||
        'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174'
      )
        .split(',')
        .map((url) => url.trim());

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Development support for other local Vite ports.
      const isLocalFrontend =
        process.env.NODE_ENV !== 'production' &&
        /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);

      if (isLocalFrontend) {
        return callback(null, true);
      }

      return callback(
        new Error(`CORS blocked origin: ${origin}`)
      );
    },

    credentials: true,

    methods: [
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS',
    ],

    allowedHeaders: [
      'Content-Type',
      'Authorization',
    ],
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(morgan('dev'));

// --------------------------------------------------
// HEALTH CHECK
// --------------------------------------------------

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'running',
    service: 'inventory-production-erp-api',
    message: 'Manufacturing ERP API is running',
    timestamp: new Date().toISOString(),
  });
});

// --------------------------------------------------
// DATABASE CONNECTION TEST
// --------------------------------------------------

app.get('/api/db-test', async (req, res) => {
  try {
    const pool = await getPool();

    const result = await pool.request().query(`
      SELECT
        DB_NAME() AS databaseName,
        @@SERVERNAME AS serverName,
        GETDATE() AS serverTime
    `);

    const databaseInfo = result.recordset[0];

    res.status(200).json({
      success: true,
      status: 'connected',
      database: databaseInfo.databaseName,
      server: databaseInfo.serverName,
      serverTime: databaseInfo.serverTime,
      message: 'SQL Server connection successful',
    });

  } catch (error) {
    console.error('Database test failed:', error.message);

    res.status(503).json({
      success: false,
      status: 'disconnected',
      message: 'Unable to connect to SQL Server',
      error: error.message,
    });
  }
});

// --------------------------------------------------
// MASTER ROUTES
// --------------------------------------------------

app.use('/api', masterRoutes);

// --------------------------------------------------
// TRANSACTION AND OTHER MASTER ROUTES
// --------------------------------------------------

app.use(
  '/api/machine-other-operators',
  machineOperatorRoutes
);

app.use('/api/labours', labourRoutes);

app.use('/api/locations', locationRoutes);

app.use('/api/currencies', currencyRoutes);

app.use('/api/taxes', taxRoutes);

// --------------------------------------------------
// COSTING ROUTES
// --------------------------------------------------

app.use('/api/costing', costingRoutes);

// --------------------------------------------------
// API 404 HANDLER
// --------------------------------------------------

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

// --------------------------------------------------
// GLOBAL ERROR HANDLER
// --------------------------------------------------

app.use((error, req, res, next) => {
  console.error('API Error:', error);

  if (res.headersSent) {
    return next(error);
  }

  const statusCode = error.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    message:
      error.message || 'Internal server error',
  });
});

export default app;
