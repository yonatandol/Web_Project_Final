const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dbPath = path.join(__dirname, 'app.sqlite');
const schemaPath = path.join(__dirname, 'schema.sql');
const db = new sqlite3.Database(dbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(error) {
      if (error) reject(error);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => {
      if (error) reject(error);
      else resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) reject(error);
      else resolve(rows);
    });
  });
}

function exec(sql) {
  return new Promise((resolve, reject) => {
    db.exec(sql, error => {
      if (error) reject(error);
      else resolve();
    });
  });
}

async function initializeDatabase() {
  await exec('PRAGMA foreign_keys = ON;');
  await exec(fs.readFileSync(schemaPath, 'utf8'));

  const activityCount = await get('SELECT COUNT(*) AS count FROM activities');
  if (!activityCount.count) {
    await run(
      'INSERT INTO activities (name, activity_date, activity_time, description, capacity) VALUES (?, ?, ?, ?, ?)',
      ['מעגל תמיכה בערב', '2026-08-07', '18:00', 'מפגש שיח פתוח בקבוצה קטנה.', 2]
    );
    await run(
      'INSERT INTO activities (name, activity_date, activity_time, description, capacity) VALUES (?, ?, ?, ?, ?)',
      ['סדנת ציור טיפולית', '2026-08-12', '17:00', 'יצירה ככלי להתמודדות רגשית.', 2]
    );
    await run(
      'INSERT INTO activities (name, activity_date, activity_time, description, capacity) VALUES (?, ?, ?, ?, ?)',
      ['טיול קהילתי בשבת', '2026-08-21', '10:00', 'פעילות קלילה בטבע.', 10]
    );
  }
}

module.exports = {
  db,
  run,
  get,
  all,
  exec,
  initializeDatabase
};
