require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/* ---------- CHITS ---------- */
app.get('/api/chits', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM chits ORDER BY id DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/chits/:id', async (req, res) => {
  try {
    const chitId = req.params.id;
    const chitRes = await db.query('SELECT * FROM chits WHERE id = $1', [chitId]);
    if (chitRes.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    
    const membersRes = await db.query('SELECT * FROM members WHERE chit_id = $1 ORDER BY id', [chitId]);
    const auctionsRes = await db.query('SELECT * FROM auctions WHERE chit_id = $1 ORDER BY month_number', [chitId]);
    const paymentsRes = await db.query('SELECT * FROM payments WHERE chit_id = $1', [chitId]);
    
    let collected = 0, pending = 0, commission = 0, paidMembersCount = 0, unpaidMembersCount = 0;
    const auctions = auctionsRes.rows;
    const payments = paymentsRes.rows;
    const currentMaxMonth = auctions.length > 0 ? Math.max(...auctions.map(a => a.month_number)) : 1;
    
    payments.forEach(p => {
      if (p.status === 'Paid') {
        collected += Number(p.amount);
        if(p.month_number === currentMaxMonth) paidMembersCount++;
      } else {
        if(p.amount > 0) pending += Number(p.amount);
        if(p.month_number === currentMaxMonth) unpaidMembersCount++;
      }
    });
    
    auctions.forEach(a => commission += Number(a.owner_commission || 0));

    res.json({ 
      ...chitRes.rows[0], 
      members: membersRes.rows, 
      auctions, 
      payments, 
      stats: { collected, pending, commission, paidMembersCount, unpaidMembersCount } 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/chits', async (req, res) => {
  const { name, total_value, members_count, duration_months, auction_date } = req.body;
  try {
    const result = await db.query(
      `INSERT INTO chits (name, total_value, members_count, duration_months, auction_date) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [name, total_value, members_count, duration_months, auction_date]
    );
    res.json({ id: result.rows[0].id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/chits/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM chits WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- MEMBERS ---------- */
app.post('/api/chits/:id/members', async (req, res) => {
  const { name, mobile, address, joining_date } = req.body;
  try {
    const result = await db.query(
      `INSERT INTO members (chit_id, name, mobile, address, joining_date) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [req.params.id, name, mobile, address, joining_date]
    );
    res.json({ id: result.rows[0].id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/members/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM members WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- AUCTIONS (Transaction Protected) ---------- */
app.post('/api/chits/:id/auctions', async (req, res) => {
  const chitId = req.params.id;
  const { month_number, auction_date, total_chit_amount, auction_pata, owner_commission, katubadi, winner_name, winner_mobile, winner_amount, other_charges, notes } = req.body;
  
  const client = await db.connect();
  try {
    await client.query('BEGIN'); // Start Transaction

    await client.query(`
      INSERT INTO auctions (chit_id, month_number, auction_date, total_chit_amount, auction_pata, owner_commission, katubadi, winner_name, winner_mobile, winner_amount, other_charges, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      ON CONFLICT (chit_id, month_number) DO UPDATE SET
        auction_date = EXCLUDED.auction_date, total_chit_amount = EXCLUDED.total_chit_amount,
        auction_pata = EXCLUDED.auction_pata, owner_commission = EXCLUDED.owner_commission,
        katubadi = EXCLUDED.katubadi, winner_name = EXCLUDED.winner_name, winner_mobile = EXCLUDED.winner_mobile,
        winner_amount = EXCLUDED.winner_amount, other_charges = EXCLUDED.other_charges, notes = EXCLUDED.notes
    `, [chitId, month_number, auction_date, total_chit_amount, auction_pata, owner_commission, katubadi, winner_name, winner_mobile, winner_amount, other_charges, notes]);

    const membersRes = await client.query('SELECT id FROM members WHERE chit_id = $1', [chitId]);
    for (const m of membersRes.rows) {
      await client.query(`
        INSERT INTO payments (chit_id, member_id, month_number, amount, status) VALUES ($1, $2, $3, 0, 'Not Paid')
        ON CONFLICT (chit_id, member_id, month_number) DO NOTHING
      `, [chitId, m.id, month_number]);
    }

    await client.query('COMMIT'); // Commit Transaction
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK'); // Rollback on error
    console.error("Auction Save Error:", err);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

/* ---------- PAYMENTS ---------- */
app.put('/api/payments/:id', async (req, res) => {
  const { amount, status, payment_date, payment_method, remarks } = req.body;
  try {
    const oldRes = await db.query('SELECT * FROM payments WHERE id = $1', [req.params.id]);
    const old = oldRes.rows[0];

    await db.query(`
      UPDATE payments SET amount = $1, status = $2, payment_date = $3, payment_method = $4, remarks = $5 WHERE id = $6
    `, [amount, status, payment_date, payment_method, remarks, req.params.id]);

    await db.query(`
      INSERT INTO audit_logs (table_name, record_id, action, old_value, new_value)
      VALUES ('payments', $1, 'UPDATE', $2, $3)
    `, [req.params.id, JSON.stringify(old), JSON.stringify(req.body)]);

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- GLOBAL SEARCH ---------- */
app.get('/api/global-members/search', async (req, res) => {
  try {
    const q = `%${req.query.q || ''}%`;
    const result = await db.query(`
      SELECT MIN(id) as id, name, mobile, address, COUNT(chit_id) as chits_joined
      FROM members
      WHERE name ILIKE $1 OR mobile ILIKE $1 OR CAST(id AS TEXT) LIKE $1
      GROUP BY name, mobile, address
    `, [q]);

    const members = result.rows;

    for (let m of members) {
      const instances = await db.query('SELECT chit_id FROM members WHERE name = $1 AND mobile = $2', [m.name, m.mobile]);
      m.schemes_details = [];
      for (let inst of instances.rows) {
        const chit = await db.query('SELECT name, total_value, duration_months, auction_date FROM chits WHERE id = $1', [inst.chit_id]);
        if (chit.rows.length > 0) {
          m.schemes_details.push({
            chit_name: chit.rows[0].name,
            chit_value: chit.rows[0].total_value,
            duration: chit.rows[0].duration_months,
            start_date: chit.rows[0].auction_date
          });
        }
      }
    }
    res.json(members);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database search failed' });
  }
});

app.get('/api/global-members/:id', async (req, res) => {
  try {
    const baseRes = await db.query('SELECT * FROM members WHERE id = $1', [req.params.id]);
    if(baseRes.rows.length === 0) return res.status(404).json({error: 'Member not found'});
    const base = baseRes.rows[0];

    const allInstances = await db.query('SELECT * FROM members WHERE name = $1 AND mobile = $2', [base.name, base.mobile]);
    
    let totalPaid = 0, totalPending = 0, totalPaidMonths = 0, totalPendingMonths = 0;
    const schemes = [];

    for (let m of allInstances.rows) {
      const chitRes = await db.query('SELECT * FROM chits WHERE id = $1', [m.chit_id]);
      if(chitRes.rows.length === 0) continue;
      const chit = chitRes.rows[0];
      
      const paymentsRes = await db.query('SELECT * FROM payments WHERE member_id = $1 ORDER BY month_number', [m.id]);
      const payments = paymentsRes.rows;
      
      let schemePaid = 0, schemePending = 0, paidMonths = 0, pendingMonths = 0, lastPaymentDate = '-';

      payments.forEach(p => {
        if(p.status === 'Paid') {
          schemePaid += Number(p.amount);
          paidMonths++;
          if(p.payment_date && p.payment_date > lastPaymentDate) lastPaymentDate = p.payment_date;
        } else if(p.amount > 0) {
          schemePending += Number(p.amount);
          pendingMonths++;
        }
      });

      totalPaid += schemePaid;
      totalPending += schemePending;
      totalPaidMonths += paidMonths;
      totalPendingMonths += pendingMonths;

      schemes.push({
        member_id: m.id, chit_id: chit.id, chit_name: chit.name, chit_value: chit.total_value,
        duration: chit.duration_months, joining_date: m.joining_date, paid: schemePaid, pending: schemePending,
        paidMonths, pendingMonths, lastPaymentDate, payments
      });
    }

    res.json({
      id: base.id, name: base.name, mobile: base.mobile, address: base.address,
      totalPaid, totalPending, totalPaidMonths, totalPendingMonths, schemes
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fallback route
app.use((req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, '0.0.0.0', () => console.log(`🚀 MADINA CHITS running on port ${PORT}`));