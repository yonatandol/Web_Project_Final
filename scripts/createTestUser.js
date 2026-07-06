const { run, get } = require('../database/db');
const { hashPassword } = require('../routes/helpers');

async function create() {
  const email = 'admin@atnachta.org';
  const pass = '123456';
  
  // Get admin user
  const user = await get('SELECT id FROM users WHERE email = ?', [email]);
  
  // Create a past activity that hasn't been rated yet
  await run('INSERT OR IGNORE INTO activities (name, activity_date, activity_time, description, capacity, created_by) VALUES (?, ?, ?, ?, ?, ?)', ['Test Past Event', '2026-06-01', '10:00', 'Testing rating', 10, 1]);
  const act = await get('SELECT id FROM activities WHERE name = ?', ['Test Past Event']);
  
  if (!user || !act) {
    console.error('Failed to get user or act from DB:', { user, act });
    return;
  }
  
  // Register the user for this activity
  await run('INSERT OR IGNORE INTO activity_registrations (user_id, activity_id) VALUES (?, ?)', [user.id, act.id]);
  
  // Make sure to delete any existing rating for this user and activity just in case
  await run('DELETE FROM activity_ratings WHERE user_id = ? AND activity_id = ?', [user.id, act.id]);
  
  console.log(`Test User created/updated!\nEmail: ${email}\nPassword: ${pass}`);
}

create().catch(console.error);
