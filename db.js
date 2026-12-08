const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const db = new Database(path.join(dataDir, 'chitfund.db'));
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  total_value REAL NOT NULL,
  members_count INTEGER NOT NULL,
  duration_months INTEGER NOT NULL,
  auction_date TEXT,
  status TEXT DEFAULT 'Active',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chit_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  mobile TEXT,
  address TEXT,
  joining_date TEXT,
  FOREIGN KEY (chit_id) REFERENCES chits(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS auctions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chit_id INTEGER NOT NULL,
  month_number INTEGER NOT NULL,
  auction_date TEXT,
  total_chit_amount REAL,
  auction_pata REAL,
  owner_commission REAL,
  katubadi REAL,
  winner_name TEXT,
  winner_mobile TEXT,
  winner_amount REAL,
  other_charges REAL,
  notes TEXT,
  UNIQUE(chit_id, month_number),
  FOREIGN KEY (chit_id) REFERENCES chits(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chit_id INTEGER NOT NULL,
  member_id INTEGER NOT NULL,
  month_number INTEGER NOT NULL,
  amount REAL DEFAULT 0,
  status TEXT DEFAULT 'Not Paid',
  payment_date TEXT,
  payment_method TEXT,
  remarks TEXT,
  UNIQUE(chit_id, member_id, month_number),
  FOREIGN KEY (chit_id) REFERENCES chits(id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
);
`);

const bcrypt = require('bcryptjs');
const row = db.prepare('SELECT COUNT(*) as c FROM users').get();
if (row.c === 0) {
  const hash = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run('admin', hash);
  console.log('✅ Default admin created → username: admin | password: admin123');
}

module.exports = db;