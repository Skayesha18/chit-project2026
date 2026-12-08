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
app.get('/api/chits', (req, res) => {
  res.json(db.prepare('SELECT * FROM chits ORDER BY id DESC').all());
});

app.get('/api/chits/:id', (req, res) => {
  const chit = db.prepare('SELECT * FROM chits WHERE id = ?').get(req.params.id);
  if (!chit) return res.status(404).json({ error: 'Not found' });
  
  const members = db.prepare('SELECT * FROM members WHERE chit_id = ? ORDER BY id').all(chit.id);
  const auctions = db.prepare('SELECT * FROM auctions WHERE chit_id = ? ORDER BY month_number').all(chit.id);
  const payments = db.prepare('SELECT * FROM payments WHERE chit_id = ?').all(chit.id);
  
  let collected = 0, pending = 0, commission = 0, paidMembersCount = 0, unpaidMembersCount = 0;
  let currentMaxMonth = auctions.length > 0 ? Math.max(...auctions.map(a => a.month_number)) : 1;
  
  payments.forEach(p => {
    if (p.status === 'Paid') {
      collected += p.amount;
      if(p.month_number === currentMaxMonth) paidMembersCount++;
    } else {
      if(p.amount > 0) pending += p.amount;
      if(p.month_number === currentMaxMonth) unpaidMembersCount++;
    }
  });
  
  auctions.forEach(a => commission += (a.owner_commission || 0));

  res.json({ 
    ...chit, 
    members, 
    auctions, 
    payments, 
    stats: { collected, pending, commission, paidMembersCount, unpaidMembersCount } 
  });
});

app.post('/api/chits', (req, res) => {
  const { name, total_value, members_count, duration_months, auction_date } = req.body;
  const info = db.prepare(`INSERT INTO chits (name, total_value, members_count, duration_months, auction_date) VALUES (?,?,?,?,?)`)
    .run(name, total_value, members_count, duration_months, auction_date);
  res.json({ id: info.lastInsertRowid });
});

app.put('/api/chits/:id', (req, res) => {
  const { name, total_value, members_count, duration_months, auction_date, status } = req.body;
  db.prepare(`UPDATE chits SET name=?, total_value=?, members_count=?, duration_months=?, auction_date=?, status=? WHERE id=?`)
    .run(name, total_value, members_count, duration_months, auction_date, status, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/chits/:id', (req, res) => {
  db.prepare('DELETE FROM chits WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

/* ---------- MEMBERS ---------- */
app.post('/api/chits/:id/members', (req, res) => {
  const { name, mobile, address, joining_date } = req.body;
  const info = db.prepare(`INSERT INTO members (chit_id, name, mobile, address, joining_date) VALUES (?,?,?,?,?)`)
    .run(req.params.id, name, mobile, address, joining_date);
  res.json({ id: info.lastInsertRowid });
});

app.put('/api/members/:id', (req, res) => {
  const { name, mobile, address, joining_date } = req.body;
  db.prepare(`UPDATE members SET name=?, mobile=?, address=?, joining_date=? WHERE id=?`)
    .run(name, mobile, address, joining_date, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/members/:id', (req, res) => {
  db.prepare('DELETE FROM members WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

/* ---------- GLOBAL MEMBER SEARCH (No Auth) ---------- */
app.get('/api/global-members/search', (req, res) => {
  try {
    const q = `%${req.query.q || ''}%`;
    const members = db.prepare(`
      SELECT MIN(id) as id, name, mobile, address, COUNT(chit_id) as chits_joined
      FROM members
      WHERE name LIKE ? OR mobile LIKE ? OR id LIKE ?
      GROUP BY name, mobile
    `).all(q, q, q);

    members.forEach(m => {
      const instances = db.prepare('SELECT chit_id FROM members WHERE name = ? AND mobile = ?').all(m.name, m.mobile);
      m.schemes_details = instances.map(inst => {
        const chit = db.prepare('SELECT name, total_value, duration_months, auction_date FROM chits WHERE id = ?').get(inst.chit_id);
        if (!chit) return null;
        return {
          chit_name: chit.name,
          chit_value: chit.total_value,
          duration: chit.duration_months,
          start_date: chit.auction_date
        };
      }).filter(Boolean);
    });

    res.json(members);
  } catch (err) {
    console.error("Search error:", err);
    res.status(500).json({ error: 'Database search failed' });
  }
});

app.get('/api/global-members/:id', (req, res) => {
  try {
    const base = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
    if(!base) return res.status(404).json({error: 'Member not found'});

    const allInstances = db.prepare('SELECT * FROM members WHERE name = ? AND mobile = ?').all(base.name, base.mobile);
    
    let totalPaid = 0;
    let totalPending = 0;
    let totalPaidMonths = 0;
    let totalPendingMonths = 0;
    const schemes = [];

    allInstances.forEach(m => {
      const chit = db.prepare('SELECT * FROM chits WHERE id = ?').get(m.chit_id);
      if(!chit) return;
      
      const payments = db.prepare('SELECT * FROM payments WHERE member_id = ? ORDER BY month_number').all(m.id);
      
      let schemePaid = 0;
      let schemePending = 0;
      let paidMonths = 0;
      let pendingMonths = 0;
      let lastPaymentDate = '-';

      payments.forEach(p => {
        if(p.status === 'Paid') {
          schemePaid += p.amount;
          paidMonths++;
          if(p.payment_date && p.payment_date > lastPaymentDate) lastPaymentDate = p.payment_date;
        } else if(p.amount > 0) {
          schemePending += p.amount;
          pendingMonths++;
        }
      });

      totalPaid += schemePaid;
      totalPending += schemePending;
      totalPaidMonths += paidMonths;
      totalPendingMonths += pendingMonths;

      schemes.push({
        member_id: m.id,
        chit_id: chit.id,
        chit_name: chit.name,
        chit_value: chit.total_value,
        duration: chit.duration_months,
        joining_date: m.joining_date,
        paid: schemePaid,
        pending: schemePending,
        paidMonths,
        pendingMonths,
        lastPaymentDate,
        payments
      });
    });

    res.json({
      id: base.id,
      name: base.name,
      mobile: base.mobile,
      address: base.address,
      totalPaid,
      totalPending,
      totalPaidMonths,
      totalPendingMonths,
      schemes
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- AUCTIONS (Winner History) ---------- */
app.post('/api/chits/:id/auctions', (req, res) => {
  const chitId = req.params.id;
  const { month_number, auction_date, total_chit_amount, auction_pata, owner_commission, katubadi, winner_name, winner_mobile, winner_amount, other_charges, notes } = req.body;

  db.prepare(`INSERT INTO auctions (chit_id, month_number, auction_date, total_chit_amount, auction_pata, owner_commission, katubadi, winner_name, winner_mobile, winner_amount, other_charges, notes)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(chit_id, month_number) DO UPDATE SET
      auction_date=excluded.auction_date, total_chit_amount=excluded.total_chit_amount,
      auction_pata=excluded.auction_pata, owner_commission=excluded.owner_commission,
      katubadi=excluded.katubadi, winner_name=excluded.winner_name, winner_mobile=excluded.winner_mobile,
      winner_amount=excluded.winner_amount, other_charges=excluded.other_charges, notes=excluded.notes`)
    .run(chitId, month_number, auction_date, total_chit_amount, auction_pata, owner_commission, katubadi, winner_name, winner_mobile, winner_amount, other_charges, notes);

  const members = db.prepare('SELECT id FROM members WHERE chit_id = ?').all(chitId);
  const stmt = db.prepare(`INSERT INTO payments (chit_id, member_id, month_number, amount, status) VALUES (?,?,?,0,'Not Paid') ON CONFLICT DO NOTHING`);
  for (const m of members) stmt.run(chitId, m.id, month_number);

  res.json({ ok: true });
});

/* ---------- PAYMENTS ---------- */
app.put('/api/payments/:id', (req, res) => {
  const { amount, status, payment_date, payment_method, remarks } = req.body;
  db.prepare('UPDATE payments SET amount=?, status=?, payment_date=?, payment_method=?, remarks=? WHERE id=?')
    .run(amount, status, payment_date, payment_method, remarks, req.params.id);
  res.json({ ok: true });
});

// Fallback route to serve index.html
app.use((req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => console.log(`🚀 MADINA CHITS running on http://localhost:${PORT}`));