import { useEffect, useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:4002/api';

function App() {
  const [employees, setEmployees] = useState([]);
  const [payslips, setPayslips] = useState([]);
  const [monthYear, setMonthYear] = useState('2026-12');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [empForm, setEmpForm] = useState({ name: '', designation: '', department: '', join_date: '' });
  const [salForm, setSalForm] = useState({
    employee_id: '',
    basic_salary: '',
    allowance_hra: '',
    allowance_other: '',
    deduction_tax: '',
    deduction_pf: '',
    deduction_other: '',
    effective_from: '2026-12-01',
  });

  const loadAll = async () => {
    try {
      const [eRes, pRes] = await Promise.all([
        axios.get(`${API}/employees`),
        axios.get(`${API}/payslips`),
      ]);
      setEmployees(eRes.data);
      setPayslips(pRes.data);
    } catch {
      setError('Could not load data. Make sure the Payroll backend is running on port 4002.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const flash = (msg, isError = false) => {
    setMessage(isError ? '' : msg);
    setError(isError ? msg : '');
  };

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/employees`, empForm);
      setEmpForm({ name: '', designation: '', department: '', join_date: '' });
      flash('Employee added.');
      loadAll();
    } catch (err) {
      flash(err.response?.data?.error || 'Failed to add employee.', true);
    }
  };

  const handleAddSalary = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/salary-structures`, salForm);
      flash('Salary structure saved.');
      loadAll();
    } catch (err) {
      flash(err.response?.data?.error || 'Failed to save salary structure.', true);
    }
  };

  const handleRunPayroll = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API}/payroll/run?month_year=${encodeURIComponent(monthYear)}`);
      flash(`${res.data.message} Generated: ${res.data.payslips_generated}`);
      loadAll();
    } catch (err) {
      flash(err.response?.data?.error || 'Payroll run failed.', true);
    }
  };

  return (
    <div style={{ maxWidth: 960, margin: '2rem auto', fontFamily: 'sans-serif', padding: '0 1rem' }}>
      <h1>Payroll Management</h1>
      {error && <p style={{ color: '#f87171' }}>{error}</p>}
      {message && <p style={{ color: '#4ade80' }}>{message}</p>}

      <section style={{ marginBottom: '2rem', padding: '1rem', border: '1px solid #444', borderRadius: 8 }}>
        <h2>Run Monthly Payroll</h2>
        <form onSubmit={handleRunPayroll} style={{ display: 'flex', gap: '0.5rem' }}>
          <input type="month" value={monthYear} onChange={(e) => setMonthYear(e.target.value)} required />
          <button type="submit">Run Payroll</button>
        </form>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
        <section style={{ padding: '1rem', border: '1px solid #444', borderRadius: 8 }}>
          <h2>Add Employee</h2>
          <form onSubmit={handleAddEmployee} style={{ display: 'grid', gap: '0.5rem' }}>
            <input placeholder="Name *" value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} required />
            <input placeholder="Designation" value={empForm.designation} onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })} />
            <input placeholder="Department" value={empForm.department} onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })} />
            <input type="date" value={empForm.join_date} onChange={(e) => setEmpForm({ ...empForm, join_date: e.target.value })} />
            <button type="submit">Add Employee</button>
          </form>
        </section>

        <section style={{ padding: '1rem', border: '1px solid #444', borderRadius: 8 }}>
          <h2>Set Salary Structure</h2>
          <form onSubmit={handleAddSalary} style={{ display: 'grid', gap: '0.5rem' }}>
            <select value={salForm.employee_id} onChange={(e) => setSalForm({ ...salForm, employee_id: e.target.value })} required>
              <option value="">Select Employee</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
            <input type="number" placeholder="Basic Salary *" value={salForm.basic_salary} onChange={(e) => setSalForm({ ...salForm, basic_salary: e.target.value })} required />
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input type="number" placeholder="HRA" value={salForm.allowance_hra} onChange={(e) => setSalForm({ ...salForm, allowance_hra: e.target.value })} />
              <input type="number" placeholder="Other Allowance" value={salForm.allowance_other} onChange={(e) => setSalForm({ ...salForm, allowance_other: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input type="number" placeholder="Tax" value={salForm.deduction_tax} onChange={(e) => setSalForm({ ...salForm, deduction_tax: e.target.value })} />
              <input type="number" placeholder="PF" value={salForm.deduction_pf} onChange={(e) => setSalForm({ ...salForm, deduction_pf: e.target.value })} />
            </div>
            <input type="date" value={salForm.effective_from} onChange={(e) => setSalForm({ ...salForm, effective_from: e.target.value })} required />
            <button type="submit">Save Salary Structure</button>
          </form>
        </section>
      </div>

      <section>
        <h2>Generated Payslips</h2>
        {payslips.length === 0 ? (
          <p>No payslips generated yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {payslips.map((p) => (
              <li key={p.id} style={{ border: '1px solid #444', padding: '0.75rem', marginBottom: '0.5rem' }}>
                <strong>{p.employee_name}</strong> ({p.month_year}) — {p.designation || 'Staff'} | {p.department || 'General'}
                <div style={{ fontSize: '0.9rem', color: '#aaa', marginTop: '0.25rem' }}>
                  Basic: ₹{p.basic_salary} | Allowances: ₹{p.total_allowances} | Deductions: ₹{p.total_deductions} | <strong>Net: ₹{p.net_salary}</strong>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default App;