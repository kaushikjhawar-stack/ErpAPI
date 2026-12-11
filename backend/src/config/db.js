
import 'dotenv/config';
import sql from 'mssql/msnodesqlv8.js';

const config = {
  server: process.env.DB_SERVER || 'DESKTOP-VU38EBI',
  database: process.env.DB_DATABASE || 'Inventory_Production_DB',
  driver: 'ODBC Driver 17 for SQL Server',

  options: {
    trustedConnection: true,
    trustServerCertificate: true,
    encrypt: false,
  },

  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },

  connectionTimeout: 15000,
  requestTimeout: 30000,
};

let pool = null;
let poolPromise = null;

export async function getPool() {
  if (pool?.connected) return pool;
  if (poolPromise) return poolPromise;

  poolPromise = (async () => {
    const connection = new sql.ConnectionPool(config);

    connection.on('error', (error) => {
      console.error('SQL Server pool error:', error.message);
      pool = null;
      poolPromise = null;
    });

    try {
      await connection.connect();
      pool = connection;

      console.log('SQL Server connected successfully');
      return connection;
    } catch (error) {
      pool = null;
      poolPromise = null;

      console.error('SQL Server connection failed:', error.message);
      throw error;
    }
  })();

  return poolPromise;
}

export async function closePool() {
  const currentPromise = poolPromise;

  pool = null;
  poolPromise = null;

  if (currentPromise) {
    try {
      const connection = await currentPromise;
      if (connection.connected) {
        await connection.close();
      }
    } catch (error) {
      console.error('SQL Server shutdown error:', error.message);
    }
  }
}

export { sql };
