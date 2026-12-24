@'
# Assignment 3: Payroll Management System

Full-stack Payroll Management application supporting employee records, salary structures, and monthly transactional payroll runs with payslip generation.

## Tech Stack
- **Frontend:** React + Vite + Axios (`http://localhost:5175`)
- **Backend:** Node.js + Express + `mysql2` (`http://localhost:4002`)
- **Database:** MySQL (`internship_payroll`)

## Database Schema
- `employees` — Employee details (`name`, `designation`, `department`, `join_date`, `status`).
- `salary_structures` — `basic_salary`, allowances (`allowance_hra`, `allowance_other`), deductions (`deduction_tax`, `deduction_pf`, `deduction_other`), and `effective_from`.
- `payroll_months` — Unique payroll periods (`YYYY-MM`).
- `payslips` — Monthly payslips with unique `(employee_id, payroll_month_id)` constraint.

## Calculation Formula
- `net_salary = basic_salary + (allowance_hra + allowance_other) - (deduction_tax + deduction_pf + deduction_other)`

## API Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check and DB connectivity |
| `GET` | `/api/employees` | List employees |
| `POST` | `/api/employees` | Add an employee |
| `GET` | `/api/salary-structures` | List salary structures |
| `POST` | `/api/salary-structures` | Save a salary structure |
| `POST` | `/api/payroll/run?month_year=YYYY-MM` | Run monthly payroll |
| `GET` | `/api/payslips` | View generated payslips |

## How to Run
1. **Backend:** `cd D:\internship_payroll\backend && node src/server.js`
2. **Frontend:** `cd D:\internship_payroll\frontend && npm run dev`
'@ | Set-Content -Path "D:\internship_payroll\docs\README.md" -Encoding UTF8