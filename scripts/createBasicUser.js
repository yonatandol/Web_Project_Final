const { run, get } = require('../database/db');
const { hashPassword } = require('../routes/helpers');

async function create() {
  const email = 'basicuser@example.com';
  const pass = 'password123';
  
  await run(`
    INSERT OR IGNORE INTO users 
    (full_name, email, phone, birth_date, city, child_name, affiliation, loss_date, password_hash, role) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['Basic User', email, '0501234567', '1990-01-01', 'Tel Aviv', 'None', 'None', '2020-01-01', hashPassword(pass), 'user']);
  
  console.log(`User created successfully!\nEmail: ${email}\nPassword: ${pass}`);
}

create().catch(console.error);
