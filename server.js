const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
const PORT = 5000;

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: 'Darpan#123',
  database: 'expense_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

app.locals.db = pool;

app.use(cors({
  origin: "*"
}));

app.use(express.json());

// app.get('/', (req, res) => {
//   res.json({ ok: true, message: 'Server is running' });
// });


// ✅ ADD EXPENSE
app.post('/add', async (req, res) => {
  const { category, amount, date } = req.body ?? {};

  if (!category || !amount || !date) {
    return res.status(400).json({ error: 'category, amount, and date required' });
  }

  try {
    const [result] = await req.app.locals.db.query(
      'INSERT INTO expenses (category, amount, date) VALUES (?, ?, ?)',
      [category, Number(amount), date]
    );

    res.json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ✅ GET EXPENSES
app.get('/expenses', async (req, res) => {
  try {
    const [rows] = await req.app.locals.db.query(
      'SELECT * FROM expenses ORDER BY date DESC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ✅ DELETE EXPENSE
app.delete('/delete/:id', async (req, res) => {
  await req.app.locals.db.query(
    'DELETE FROM expenses WHERE id=?',
    [req.params.id]
  );
  res.sendStatus(200);
});


// 🔥 NEW: SAVE BUDGET
app.post('/budget', async (req, res) => {
  const { budget } = req.body;

  if (budget == null) {
    return res.status(400).json({ error: 'budget required' });
  }

  try {
    const [rows] = await pool.query('SELECT id FROM budget LIMIT 1');

    if (rows.length === 0) {
      // insert first time
      await pool.query('INSERT INTO budget (amount) VALUES (?)', [budget]);
    } else {
      // update existing
      await pool.query('UPDATE budget SET amount = ? WHERE id = ?', [
        budget,
        rows[0].id,
      ]);
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// 🔥 NEW: GET BUDGET
app.get('/budget', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT amount FROM budget LIMIT 1');
    res.json({ budget: rows[0]?.amount || 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use(express.static(__dirname+"/public"));

const path = require("path");

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});