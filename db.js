const { Pool } = require('pg');
require('dotenv').config();

// If testing locally, put DATABASE_URL in a .env file.
// On Render, this is automatically injected.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('localhost') 
    ? { rejectUnauthorized: false } 
    : false
});

async function initDB() {
  try {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS chits (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          total_value NUMERIC NOT NULL,
          members_count INTEGER NOT NULL,
          duration_months INTEGER NOT NULL,
          auction_date VARCHAR(50),
          status VARCHAR(50) DEFAULT 'Active',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS members (
          id SERIAL PRIMARY KEY,
          chit_id INTEGER REFERENCES chits(id) ON DELETE CASCADE,
          name VARCHAR(255) NOT NULL,
          mobile VARCHAR(50),
          address TEXT,
          joining_date VARCHAR(50)
        );

        CREATE TABLE IF NOT EXISTS auctions (
          id SERIAL PRIMARY KEY,
          chit_id INTEGER REFERENCES chits(id) ON DELETE CASCADE,
          month_number INTEGER NOT NULL,
          auction_date VARCHAR(50),
          total_chit_amount NUMERIC,
          auction_pata NUMERIC,
          owner_commission NUMERIC,
          katubadi NUMERIC,
          winner_name VARCHAR(255),
          winner_mobile VARCHAR(50),
          winner_amount NUMERIC,
          other_charges NUMERIC,
          notes TEXT,
          UNIQUE(chit_id, month_number)
        );

        CREATE TABLE IF NOT EXISTS payments (
          id SERIAL PRIMARY KEY,
          chit_id INTEGER REFERENCES chits(id) ON DELETE CASCADE,
          member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
          month_number INTEGER NOT NULL,
          amount NUMERIC DEFAULT 0,
          status VARCHAR(50) DEFAULT 'Not Paid',
          payment_date VARCHAR(50),
          payment_method VARCHAR(50),
          remarks TEXT,
          UNIQUE(chit_id, member_id, month_number)
        );
        
        CREATE TABLE IF NOT EXISTS audit_logs (
          id SERIAL PRIMARY KEY,
          table_name VARCHAR(50),
          record_id INTEGER,
          action VARCHAR(50),
          old_value TEXT,
          new_value TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log("✅ PostgreSQL Database Connected & Tables Verified");
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("❌ Database Init Error:", err.message);
  }
}

initDB();
module.exports = pool;