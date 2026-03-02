require('dotenv').config();
const mysql = require('mysql2/promise');

async function run() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
    connectionLimit: 5
  });

  try {
    const [result] = await pool.query(`
      UPDATE subscriptions
      SET status = 'Expired'
      WHERE end_date < CURDATE() AND status NOT IN ('Cancelled','Expired')
    `);
    console.log('Status updater affected rows:', result.affectedRows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

run().catch(e => { console.error(e); process.exit(1); });