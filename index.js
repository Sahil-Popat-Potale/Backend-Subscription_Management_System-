require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const { body, param, validationResult } = require('express-validator');

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  waitForConnections: true,
  connectionLimit: 10
});

// validation middleware
function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
}

const subscriptionValidation = [
  body('user_email').isEmail().withMessage('Valid email required'),
  body('plan_name').isString().notEmpty().withMessage('plan_name required'),
  body('start_date').isISO8601().withMessage('start_date ISO required'),
  body('end_date').isISO8601().withMessage('end_date ISO required'),
  body('monthly_cost').isFloat({ min: 0 }).withMessage('monthly_cost >= 0'),
  body('status').isIn(['Active', 'Expired', 'Cancelled']).withMessage('invalid status')
];

// GET all subscriptions
app.get('/api/subscriptions', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM subscriptions ORDER BY subscription_id DESC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// GET single
app.get('/api/subscriptions/:id', param('id').isInt(), handleValidation, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM subscriptions WHERE subscription_id = ?', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// CREATE
app.post('/api/subscriptions', subscriptionValidation, handleValidation, async (req, res) => {
  try {
    const { user_email, plan_name, start_date, end_date, monthly_cost, status } = req.body;

    if (new Date(end_date) < new Date(start_date)) {
      return res.status(400).json({ error: 'end_date must be on or after start_date' });
    }

    const [result] = await pool.query(
      `INSERT INTO subscriptions 
      (user_email, plan_name, start_date, end_date, monthly_cost, status)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [user_email, plan_name, start_date, end_date, monthly_cost, status]
    );

    const [rows] = await pool.query('SELECT * FROM subscriptions WHERE subscription_id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// UPDATE
app.put('/api/subscriptions/:id', param('id').isInt(), subscriptionValidation, handleValidation, async (req, res) => {
  try {
    const id = req.params.id;
    const { user_email, plan_name, start_date, end_date, monthly_cost, status } = req.body;

    if (new Date(end_date) < new Date(start_date)) {
      return res.status(400).json({ error: 'end_date must be on or after start_date' });
    }

    const [result] = await pool.query(
      `UPDATE subscriptions SET user_email=?, plan_name=?, start_date=?, end_date=?, monthly_cost=?, status=? WHERE subscription_id=?`,
      [user_email, plan_name, start_date, end_date, monthly_cost, status, id]
    );

    if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });

    const [rows] = await pool.query('SELECT * FROM subscriptions WHERE subscription_id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// DELETE
app.delete('/api/subscriptions/:id', param('id').isInt(), handleValidation, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM subscriptions WHERE subscription_id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// small health check
app.get('/api/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT;
app.listen(PORT, () => console.log(`Backend listening on port: http://${process.env.DB_HOST}:${process.env.PORT}/api/subscriptions/`));