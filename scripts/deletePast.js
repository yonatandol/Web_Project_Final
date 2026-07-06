const { run, all } = require('../database/db');
async function go() {
  const acts = await all("SELECT id, name, activity_date FROM activities WHERE activity_date < date('now')");
  console.log('Past activities found:', acts.length);
  for (const a of acts) {
    await run('DELETE FROM activities WHERE id = ?', [a.id]);
    console.log('DELETED:', a.id, a.name, a.activity_date);
  }
  console.log('Done!');
  process.exit(0);
}
go().catch(e => { console.error(e); process.exit(1); });
