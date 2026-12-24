const express = require('express');
const cors = require('cors');
const pool = require('./config/db');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: process.env.DB_NAME });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// ---- EMPLOYEES ----
app.get('/api/employees', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM employees ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/employees', async (req, res) => {
  const { name, designation, department, join_date, status = 'ACTIVE' } = req.body;
  if (!name) return res.status(400).json({ error: 'Employee name is required.' });
  try {
    const [result] = await pool.query(
      `INSERT INTO employees (name, designation, department, join_date, status)
       VALUES (?, ?, ?, ?, ?)`,
      [name, designation, department, join_date || null, status]
    );
    res.status(201).json({ id: result.insertId, message: 'Employee added' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- SALARY STRUCTURES ----
app.get('/api/salary-structures', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT s.*, e.name AS employee_name
      FROM salary_structures s
      JOIN employees e ON e.id = s.employee_id
      ORDER BY s.effective_from DESC, s.id DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/salary-structures', async (req, res) => {
  const {
    employee_id,
    basic_salary,
    allowance_hra,
    allowance_other,
    deduction_tax,
    deduction_pf,
    deduction_other,
    effective_from,
  } = req.body;
  if (!employee_id || !basic_salary || !effective_from) {
    return res.status(400).json({ error: 'employee_id, basic_salary, and effective_from are required.' });
  }
  try {
    const [result] = await pool.query(
      `INSERT INTO salary_structures
       (employee_id, basic_salary, allowance_hra, allowance_other, deduction_tax, deduction_pf, deduction_other, effective_from)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(employee_id),
        Number(basic_salary),
        Number(allowance_hra) || 0,
        Number(allowance_other) || 0,
        Number(deduction_tax) || 0,
        Number(deduction_pf) || 0,
        Number(deduction_other) || 0,
        effective_from,
      ]
    );
    res.status(201).json({ id: result.insertId, message: 'Salary structure saved' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- PAYROLL RUN ----
app.post('/api/payroll/run', async (req, res) => {
  const month_year = req.query.month_year || req.body.month_year;
  if (!month_year || !/^\d{4}-\d{2}$/.test(month_year)) {
    return res.status(400).json({ error: 'Provide month_year in YYYY-MM format (e.g. 2026-12).' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Ensure payroll_months row exists
    await conn.query('INSERT IGNORE INTO payroll_months (month_year) VALUES (?)', [month_year]);
    const [[pm]] = await conn.query('SELECT id FROM payroll_months WHERE month_year = ?', [month_year]);

    const [employees] = await conn.query(`SELECT id FROM employees WHERE status = 'ACTIVE'`);
    let generated = 0;

    for (const emp of employees) {
      const [[sal]] = await conn.query(
        `SELECT * FROM salary_structures WHERE employee_id = ? ORDER BY effective_from DESC, id DESC LIMIT 1`,
        [emp.id]
      );
      if (!sal) continue;

      const basic = Number(sal.basic_salary);
      const totalAllowances = Number(sal.allowance_hra) + Number(sal.allowance_other);
      const totalDeductions = Number(sal.deduction_tax) + Number(sal.deduction_pf) + Number(sal.deduction_other);
      const net = basic + totalAllowances - totalDeductions;

      const [ins] = await conn.query(
        `INSERT IGNORE INTO payslips
         (employee_id, payroll_month_id, basic_salary, total_allowances, total_deductions, net_salary)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [emp.id, pm.id, basic, totalAllowances, totalDeductions, net]
      );
      if (ins.affectedRows > 0) generated++;
    }

    await conn.commit();
    res.json({ message: `Payroll run completed for ${month_year}.`, payslips_generated: generated });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// ---- PAYSLIPS ----
app.get('/api/payslips', async (req, res) => {
  const { month_year = '' } = req.query;
  try {
    let query = `
      SELECT p.*, e.name AS employee_name, e.designation, e.department, pm.month_year
      FROM payslips p
      JOIN employees e ON e.id = p.employee_id
      JOIN payroll_months pm ON pm.id = p.payroll_month_id
    `;
    const params = [];
    if (month_year) {
      query += ' WHERE pm.month_year = ?';
      params.push(month_year);
    }
    query += ' ORDER BY pm.month_year DESC, e.name ASC';
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 4002;
app.listen(PORT, () => console.log(`Payroll API running on http://localhost:${PORT}`));