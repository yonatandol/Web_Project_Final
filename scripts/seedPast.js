const { run, get, all } = require('../database/db');

async function seedPastActivities() {
  try {
    console.log("Seeding past activities...");
    
    // Check if admin user exists (to create activities)
    const admin = await get("SELECT id FROM users WHERE email = 'admin@atnachta.org'");
    if (!admin) {
      console.log("Admin user not found. Run standard seed first.");
      return;
    }

    // Insert past activities
    const activitiesData = [
      {
        name: 'יוגה ביער',
        date: '2026-06-15',
        time: '08:00',
        desc: 'סדנת יוגה מרגיעה בחיק הטבע עם המון שקט ושלווה. מתאימה לכל הרמות.',
        capacity: 15
      },
      {
        name: 'שיח לתוך הלילה - הרצאה של אב שכול',
        date: '2026-06-22',
        time: '21:00',
        desc: 'מפגש פתוח ומרגש אל תוך הלילה עם אב שכול שמשתף על תהליך האובדן, ההתמודדות והבחירה בחיים.',
        capacity: 30
      },
      {
        name: 'מעגל הקשבה ותמיכה',
        date: '2026-07-01',
        time: '18:30',
        desc: 'מעגל שיתוף פתוח באווירה בטוחה ומכילה. הזדמנות לדבר, להקשיב ולהיות יחד בטבע.',
        capacity: 20
      }
    ];

    const insertedActivityIds = [];

    for (let act of activitiesData) {
      // Avoid duplicate seeding
      const exists = await get("SELECT id FROM activities WHERE name = ?", [act.name]);
      if (!exists) {
        await run(
          'INSERT INTO activities (name, activity_date, activity_time, description, capacity, created_by) VALUES (?, ?, ?, ?, ?, ?)',
          [act.name, act.date, act.time, act.desc, act.capacity, admin.id]
        );
        const newAct = await get("SELECT id FROM activities WHERE name = ?", [act.name]);
        insertedActivityIds.push(newAct.id);
        console.log(`Inserted activity: ${act.name}`);
      } else {
        insertedActivityIds.push(exists.id);
      }
    }

    // Get a few normal users to rate these activities
    const users = await all("SELECT id, full_name FROM users WHERE role != 'admin' LIMIT 3");
    if (users.length === 0) {
      console.log("No normal users found to review activities.");
      return;
    }

    // Add registrations and ratings
    const comments = [
      "היה פשוט מדהים ומרפא לנפש. תודה רבה על היוזמה המבורכת!",
      "חוויה בלתי נשכחת, המרחב הרגיש מאוד עוטף ומכיל.",
      "תודה רבה לכל מי שלקח חלק בארגון, נתן לי הרבה כוח.",
      "אחת החוויות המשמעותיות שעברתי לאחרונה.",
      "מפגש עוצמתי מאוד בלב היער. מומלץ בחום לכולם."
    ];

    for (let actId of insertedActivityIds) {
      let commentIndex = 0;
      for (let user of users) {
        // Register user
        await run('INSERT OR IGNORE INTO activity_registrations (user_id, activity_id) VALUES (?, ?)', [user.id, actId]);
        
        // Add rating
        const rating = Math.random() > 0.5 ? 5 : 4; // Mostly 5 stars
        const comment = comments[(actId + commentIndex) % comments.length];
        await run(
          'INSERT OR IGNORE INTO activity_ratings (user_id, activity_id, rating, comment) VALUES (?, ?, ?, ?)',
          [user.id, actId, rating, comment]
        );
        commentIndex++;
      }
      console.log(`Seeded registrations and ratings for activity ID ${actId}`);
    }
    
    console.log("Seeding complete!");
  } catch (error) {
    console.error("Error seeding database:", error);
  }
}

seedPastActivities();
