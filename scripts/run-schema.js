/**
 * Run database-schema.sql using the app's PostgreSQL connection.
 * Creates library_db if it doesn't exist, then applies the schema.
 * Usage: node scripts/run-schema.js
 */
const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const schemaPath = path.join(__dirname, '..', 'database-schema.sql');
const dbName = process.env.DB_NAME || 'library_db';

async function run() {
  const adminPool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: 'postgres',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  });

  try {
    const res = await adminPool.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );
    if (res.rows.length === 0) {
      await adminPool.query(`CREATE DATABASE ${dbName}`);
      console.log(`Database "${dbName}" created.`);
    }
  } catch (err) {
    console.error('Create DB error:', err.message);
    await adminPool.end();
    process.exit(1);
  }
  await adminPool.end();

  const pool = require('../src/config/database');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const sqlToRun = sql.replace(
    /-- ============================================================================\n-- Verification Queries[\s\S]*-- End of Schema/,
    '-- Schema applied successfully'
  );

  try {
    await pool.query(sqlToRun);
    console.log('Schema applied successfully to', dbName + '.');
  } catch (err) {
    console.error('Schema error:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

run();
