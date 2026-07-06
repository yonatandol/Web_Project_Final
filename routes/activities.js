const express = require('express');
const { all, get, run } = require('../database/db');
const { layout, escapeHtml, requireLogin, requireAdmin, isValidDate, formatDate } = require('./helpers');

const router = express.Router();

function isActivityPast(activity) {
  const dateTime = new Date(`${activity.activity_date}T${activity.activity_time || '23:59'}`);
  return Number.isNaN(dateTime.getTime()) || dateTime < new Date();
}

async function activitiesWithStatus(userId = null, onlyMine = false) {
  const activities = await all(`
    SELECT
      activities.*,
      COUNT(DISTINCT activity_registrations.user_id) AS registered_count,
      COUNT(DISTINCT waiting_list.user_id) AS waiting_count,
      COUNT(DISTINCT activity_ratings.id) AS rating_count,
      AVG(activity_ratings.rating) AS avg_rating
    FROM activities
    LEFT JOIN activity_registrations ON activity_registrations.activity_id = activities.id
    LEFT JOIN waiting_list ON waiting_list.activity_id = activities.id
    LEFT JOIN activity_ratings ON activity_ratings.activity_id = activities.id
    GROUP BY activities.id
    ORDER BY activities.activity_date DESC, activities.activity_time DESC
  `);

  const allRatings = await all(`
    SELECT activity_ratings.*, users.full_name
    FROM activity_ratings
    JOIN users ON users.id = activity_ratings.user_id
  `);
  
  const ratingsByActivity = {};
  for (const r of allRatings) {
    if (!ratingsByActivity[r.activity_id]) ratingsByActivity[r.activity_id] = [];
    ratingsByActivity[r.activity_id].push(r);
  }

  const registeredRows = userId
    ? await all('SELECT activity_id FROM activity_registrations WHERE user_id = ?', [userId])
    : [];
  const waitingRows = userId
    ? await all('SELECT activity_id FROM waiting_list WHERE user_id = ?', [userId])
    : [];
  const ratedRows = userId
    ? await all('SELECT activity_id FROM activity_ratings WHERE user_id = ?', [userId])
    : [];

  const registeredIds = new Set(registeredRows.map(row => row.activity_id));
  const waitingIds = new Set(waitingRows.map(row => row.activity_id));
  const ratedIds = new Set(ratedRows.map(row => row.activity_id));

  return activities
    .map(activity => ({
      ...activity,
      isRegistered: registeredIds.has(activity.id),
      isWaiting: waitingIds.has(activity.id),
      hasRated: ratedIds.has(activity.id),
      isPast: isActivityPast(activity),
      isFull: activity.registered_count >= activity.capacity,
      ratingsList: ratingsByActivity[activity.id] || [],
      avg_rating: activity.avg_rating ? Number(activity.avg_rating).toFixed(1) : null
    }))
    .filter(activity => !onlyMine || activity.isRegistered || activity.isWaiting);
}

function actionForm(activity) {
  if (activity.isPast) {
    return '<p class="activity-closed">הפעילות הסתיימה - ההרשמה סגורה.</p>';
  }

  if (!activity.isRegistered && !activity.isWaiting && activity.isFull) {
    return `
      <form action="/waiting-list/join" method="POST" class="inline-form">
        <input type="hidden" name="activityId" value="${activity.id}">
        <button type="submit">הצטרפות לרשימת המתנה</button>
      </form>
    `;
  }

  if (activity.isRegistered || activity.isWaiting) {
    return `
      <form action="/activities/leave" method="POST" class="inline-form">
        <input type="hidden" name="activityId" value="${activity.id}">
        <button type="submit" class="cancel-btn">ביטול השתתפות / עזיבה</button>
      </form>
    `;
  }

  return `
    <form action="/activities/join" method="POST" class="inline-form">
      <input type="hidden" name="activityId" value="${activity.id}">
      <button type="submit">הצטרפות / הרשמה</button>
    </form>
  `;
}

function ratingForm(activity) {
  if (!activity.isRegistered || activity.hasRated || !activity.isPast) return '';
  return `
    <form action="/ratings/create" method="POST" class="rating-form">
      <input type="hidden" name="activityId" value="${activity.id}">
      <label>דירוג פעילות:</label>
      <div class="star-rating">
        <input type="radio" id="star5-${activity.id}" name="rating" value="5" required /><label for="star5-${activity.id}" title="5 כוכבים">★</label>
        <input type="radio" id="star4-${activity.id}" name="rating" value="4" /><label for="star4-${activity.id}" title="4 כוכבים">★</label>
        <input type="radio" id="star3-${activity.id}" name="rating" value="3" /><label for="star3-${activity.id}" title="3 כוכבים">★</label>
        <input type="radio" id="star2-${activity.id}" name="rating" value="2" /><label for="star2-${activity.id}" title="2 כוכבים">★</label>
        <input type="radio" id="star1-${activity.id}" name="rating" value="1" /><label for="star1-${activity.id}" title="כוכב 1">★</label>
      </div>
      <textarea name="comment" maxlength="160" placeholder="תגובה קצרה"></textarea>
      <button type="submit">שמירת דירוג</button>
    </form>
  `;
}

function activityCard(activity, showRating = false, isAdmin = false) {
  const spotsLeft = Math.max(activity.capacity - activity.registered_count, 0);
  const status = activity.isWaiting
    ? '<p><strong>סטטוס:</strong> ברשימת המתנה</p>'
    : activity.isRegistered
      ? '<p><strong>סטטוס:</strong> רשום/ה</p>'
      : '';

  let ratingsHtml = '';
  if (activity.rating_count > 0) {
    ratingsHtml += `<div class="activity-ratings-summary">
      <strong>דירוג קהילה:</strong> ${activity.avg_rating} מתוך 5 (${activity.rating_count} מדרגים)
    </div>`;
    const commentsList = activity.ratingsList.filter(r => r.comment).map(r => `
      <div class="rating-comment-item">
        <div class="rating-stars">
          ${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}
        </div>
        <strong>${escapeHtml(r.full_name)}</strong>
        <p>${escapeHtml(r.comment)}</p>
        ${isAdmin ? `
          <form action="/ratings/delete" method="POST" class="inline-form">
            <input type="hidden" name="ratingId" value="${r.id}">
            <button type="submit" class="cancel-btn btn-small" style="font-size: 0.8rem; padding: 0.2rem 0.5rem; margin-top: 5px;">מחיקה</button>
          </form>
        ` : ''}
      </div>
    `).join('');
    if (commentsList) {
      ratingsHtml += `<div class="activity-comments-section">
          <h4 style="margin: 15px 0 10px 0; color: #6b5b4d; font-size: 1.1rem;">תגובות משתתפים:</h4>
          <div class="activity-comments">${commentsList}</div>
        </div>`;
    }
  }

  return `
    <article class="my-activity-card ${activity.isWaiting ? 'waiting' : ''}">
      <h3>${escapeHtml(activity.name)}</h3>
      <p><strong>תאריך:</strong> ${escapeHtml(formatDate(activity.activity_date))}</p>
      <p><strong>שעה:</strong> ${escapeHtml(activity.activity_time)}</p>
      <p>${escapeHtml(activity.description)}</p>
      <p><strong>מקומות פנויים:</strong> ${spotsLeft} מתוך ${activity.capacity}</p>
      ${status}
      ${actionForm(activity)}
      ${ratingsHtml}
      ${showRating ? ratingForm(activity) : ''}
      ${isAdmin && !activity.isPast ? `
        <div style="margin-top: 12px; padding-top: 12px; border-top: 1px dashed #d0c9bd;">
          <form action="/admin/activities/delete" method="POST" class="inline-form">
            <input type="hidden" name="activityId" value="${activity.id}">
            <input type="hidden" name="redirectTo" value="/activities">
            <button type="submit" class="cancel-btn" style="width:auto; padding: 0.3rem 0.8rem; font-size: 0.85rem;" onclick="return confirm('ביטול הפעילות \"${escapeHtml(activity.name)}\" - הפעולה תמחק את כל הנרשמים ותשלח עדכון לקהילה. המשך?')"><span>ביטול פעילות ✕</span></button>
          </form>
        </div>
      ` : ''}
    </article>
  `;
}

router.get('/activities', async (req, res, next) => {
  try {
    const isAdmin = req.session.user?.role === 'admin';
    const allActivities = await activitiesWithStatus(req.session.user?.id);
    // Only show upcoming (non-past) activities on this page
    const activities = allActivities.filter(a => !a.isPast);
    const html = activities.length
      ? activities.map(activity => activityCard(activity, false, isAdmin)).join('')
      : '<p class="empty-state">אין פעילויות קרובות עתה.</p>';

    res.send(layout(req, 'פעילויות', `
      <main class="activities-page">
        <h1>פעילויות קרובות</h1>
        <section class="my-activities-section">
          <div class="my-activities-list">${html}</div>
        </section>
      </main>
    `));
  } catch (error) {
    next(error);
  }
});

router.get('/my-activities', requireLogin, async (req, res, next) => {
  try {
    const isAdmin = req.session.user?.role === 'admin';
    const activities = await activitiesWithStatus(req.session.user.id, true);
    const html = activities.length
      ? activities.map(activity => activityCard(activity, true, isAdmin)).join('')
      : '<p class="empty-state">עדיין לא נרשמת לפעילויות.</p>';

    res.send(layout(req, 'הפעילויות שלי', `
      <main class="activities-page">
        <h1>הפעילויות שלי</h1>
        <section class="my-activities-section">
          <div class="my-activities-list">${html}</div>
        </section>
      </main>
    `));
  } catch (error) {
    next(error);
  }
});

router.post('/activities/join', requireLogin, async (req, res, next) => {
  try {
    const activityId = Number(req.body.activityId);
    const activity = await get('SELECT * FROM activities WHERE id = ?', [activityId]);
    if (!activity) {
      req.session.message = { type: 'error', text: 'הפעילות לא נמצאה.' };
      return res.redirect('/activities');
    }

    if (isActivityPast(activity)) {
      req.session.message = { type: 'error', text: 'אי אפשר להירשם לפעילות שכבר עברה.' };
      return res.redirect('/activities');
    }

    const existing = await get(
      'SELECT id FROM activity_registrations WHERE user_id = ? AND activity_id = ?',
      [req.session.user.id, activityId]
    );
    if (existing) {
      req.session.message = { type: 'error', text: 'כבר נרשמת לפעילות הזו.' };
      return res.redirect('/activities');
    }

    const count = await get('SELECT COUNT(*) AS count FROM activity_registrations WHERE activity_id = ?', [activityId]);
    if (count.count >= activity.capacity) {
      req.session.message = { type: 'error', text: 'הפעילות מלאה. אפשר להצטרף לרשימת המתנה בלבד.' };
      return res.redirect('/activities');
    }

    await run(
      'INSERT INTO activity_registrations (user_id, activity_id) VALUES (?, ?)',
      [req.session.user.id, activityId]
    );
    await run('DELETE FROM waiting_list WHERE user_id = ? AND activity_id = ?', [req.session.user.id, activityId]);

    req.session.message = { type: 'success', text: 'נרשמת בהצלחה לפעילות.' };
    return res.redirect('/activities');
  } catch (error) {
    return next(error);
  }
});

router.post('/activities/leave', requireLogin, async (req, res, next) => {
  try {
    const activityId = Number(req.body.activityId);
    const registration = await get(
      'SELECT id FROM activity_registrations WHERE user_id = ? AND activity_id = ?',
      [req.session.user.id, activityId]
    );
    const waiting = await get(
      'SELECT id FROM waiting_list WHERE user_id = ? AND activity_id = ?',
      [req.session.user.id, activityId]
    );

    if (!registration && !waiting) {
      req.session.message = { type: 'error', text: 'אי אפשר לבטל פעילות שלא נרשמת אליה.' };
      return res.redirect('/activities');
    }

    await run('DELETE FROM waiting_list WHERE user_id = ? AND activity_id = ?', [req.session.user.id, activityId]);

    if (registration) {
      await run('DELETE FROM activity_registrations WHERE user_id = ? AND activity_id = ?', [req.session.user.id, activityId]);
      const nextWaiting = await get(
        'SELECT * FROM waiting_list WHERE activity_id = ? ORDER BY created_at ASC LIMIT 1',
        [activityId]
      );
      if (nextWaiting) {
        await run('INSERT INTO activity_registrations (user_id, activity_id) VALUES (?, ?)', [nextWaiting.user_id, activityId]);
        await run('DELETE FROM waiting_list WHERE id = ?', [nextWaiting.id]);
      }
    }

    req.session.message = { type: 'success', text: 'ההרשמה בוטלה.' };
    return res.redirect('/my-activities');
  } catch (error) {
    return next(error);
  }
});

router.post('/waiting-list/join', requireLogin, async (req, res, next) => {
  try {
    const activityId = Number(req.body.activityId);
    const activity = await get('SELECT * FROM activities WHERE id = ?', [activityId]);
    if (!activity) {
      req.session.message = { type: 'error', text: 'הפעילות לא נמצאה.' };
      return res.redirect('/activities');
    }

    if (isActivityPast(activity)) {
      req.session.message = { type: 'error', text: 'אי אפשר להצטרף לרשימת המתנה של פעילות שכבר עברה.' };
      return res.redirect('/activities');
    }

    const existingRegistration = await get(
      'SELECT id FROM activity_registrations WHERE user_id = ? AND activity_id = ?',
      [req.session.user.id, activityId]
    );
    if (existingRegistration) {
      req.session.message = { type: 'error', text: 'כבר נרשמת לפעילות הזו.' };
      return res.redirect('/activities');
    }

    const count = await get('SELECT COUNT(*) AS count FROM activity_registrations WHERE activity_id = ?', [activityId]);
    if (count.count < activity.capacity) {
      req.session.message = { type: 'error', text: 'יש עדיין מקום בפעילות, יש להירשם רגיל.' };
      return res.redirect('/activities');
    }

    await run(
      'INSERT OR IGNORE INTO waiting_list (user_id, activity_id) VALUES (?, ?)',
      [req.session.user.id, activityId]
    );
    req.session.message = { type: 'success', text: 'נוספת לרשימת ההמתנה.' };
    return res.redirect('/my-activities');
  } catch (error) {
    return next(error);
  }
});

router.get('/admin', requireAdmin, async (req, res, next) => {
  try {
    const activities = await all(
      "SELECT * FROM activities WHERE activity_date >= date('now') ORDER BY activity_date ASC, activity_time ASC"
    );
    const listHtmlPromises = activities.map(async (activity) => {
      const registered = await all(
        `SELECT users.id, users.full_name, users.email, users.phone 
         FROM activity_registrations 
         JOIN users ON activity_registrations.user_id = users.id 
         WHERE activity_id = ?`, 
        [activity.id]
      );
      
      const waitlisted = await all(
        `SELECT users.id, users.full_name, users.email, users.phone 
         FROM waiting_list 
         JOIN users ON waiting_list.user_id = users.id 
         WHERE activity_id = ?`, 
        [activity.id]
      );

      const registeredHtml = registered.length 
        ? registered.map(u => `
            <li>
              <strong>${escapeHtml(u.full_name)}</strong> &mdash; ${escapeHtml(u.email)} &mdash; ${escapeHtml(u.phone)}
              <form action="/admin/registrations/delete" method="POST" class="inline-form" style="display:inline; margin-right:10px;">
                <input type="hidden" name="activityId" value="${activity.id}">
                <input type="hidden" name="userId" value="${u.id}">
                <input type="hidden" name="listType" value="registered">
                <button type="submit" class="cancel-btn btn-small" style="font-size: 0.75rem; padding: 0.1rem 0.4rem; border-radius:4px;">הסרה</button>
              </form>
            </li>`).join('') 
        : '<li>אין רשומים</li>';
        
      const waitlistedHtml = waitlisted.length 
        ? waitlisted.map(u => `
            <li>
              <strong>${escapeHtml(u.full_name)}</strong> &mdash; ${escapeHtml(u.email)} &mdash; ${escapeHtml(u.phone)}
              <form action="/admin/registrations/delete" method="POST" class="inline-form" style="display:inline; margin-right:10px;">
                <input type="hidden" name="activityId" value="${activity.id}">
                <input type="hidden" name="userId" value="${u.id}">
                <input type="hidden" name="listType" value="waiting">
                <button type="submit" class="cancel-btn btn-small" style="font-size: 0.75rem; padding: 0.1rem 0.4rem; border-radius:4px;">הסרה</button>
              </form>
            </li>`).join('') 
        : '';

      return `
      <article class="admin-activity-card">
        <h3>${escapeHtml(activity.name)}</h3>
        <p><strong>תאריך:</strong> ${escapeHtml(formatDate(activity.activity_date))}</p>
        <p><strong>שעה:</strong> ${escapeHtml(activity.activity_time)}</p>
        <p><strong>מספר מקומות:</strong> ${activity.capacity} (רשומים: ${registered.length})</p>
        <p>${escapeHtml(activity.description)}</p>
        <div style="margin-top: 15px;">
          <a href="/admin/activities/delete-get?activityId=${activity.id}&redirectTo=/admin"
             class="cancel-btn"
             style="display:inline-block; padding: 0.3rem 0.8rem; font-size: 0.85rem; text-decoration:none; border-radius:14px; cursor:pointer;"
             onclick="return confirm('האם את/ה בטוח/ה שברצונך למחוק פעילות זו לחלוטין? פעולה זו תמחק גם את כל הנרשמים והדירוגים ולא ניתן לשחזר אותה.')">מחיקת פעילות (ביטול)</a>
        </div>
        <div class="registered-users-list">
          <h4>משתתפים רשומים:</h4>
          <ul>${registeredHtml}</ul>
          ${waitlisted.length ? `<h4>רשימת המתנה:</h4><ul>${waitlistedHtml}</ul>` : ''}
        </div>
      </article>
      `;
    });

    const listHtmlArray = await Promise.all(listHtmlPromises);
    const list = listHtmlArray.join('');

    res.send(layout(req, 'ניהול', `
      <main class="admin-section">
        <h1>ניהול פעילויות</h1>
        <form action="/admin/activities/create" method="POST">
          <input type="text" name="name" placeholder="שם הפעילות" required>
          <input type="date" name="activityDate" required>
          <input type="time" name="activityTime" required>
          <input type="number" name="capacity" min="1" placeholder="מספר מקומות" required>
          <textarea name="description" placeholder="תיאור קצר" required></textarea>
          <button type="submit">הוספת פעילות</button>
        </form>
        <h2>פעילויות קיימות</h2>
        ${list}
      </main>
    `));
  } catch (error) {
    next(error);
  }
});

router.post('/admin/activities/create', requireAdmin, async (req, res, next) => {
  try {
    const { name, activityDate, activityTime, capacity, description } = req.body;
    if (!name || !isValidDate(activityDate) || !activityTime || !Number(capacity) || !description) {
      req.session.message = { type: 'error', text: 'יש למלא את כל פרטי הפעילות בצורה תקינה.' };
      return res.redirect('/admin');
    }

    await run(
      `INSERT INTO activities (name, activity_date, activity_time, description, capacity, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name.trim(), activityDate, activityTime, description.trim(), Number(capacity), req.session.user.id]
    );
    req.session.message = { type: 'success', text: 'הפעילות נוספה.' };
    return res.redirect('/admin');
  } catch (error) {
    return next(error);
  }
});

router.post('/admin/registrations/delete', requireAdmin, async (req, res, next) => {
  try {
    const { activityId, userId, listType } = req.body;
    
    if (listType === 'registered') {
      await run('DELETE FROM activity_registrations WHERE activity_id = ? AND user_id = ?', [activityId, userId]);
      
      const nextWaiting = await get('SELECT * FROM waiting_list WHERE activity_id = ? ORDER BY id ASC LIMIT 1', [activityId]);
      if (nextWaiting) {
        await run('INSERT INTO activity_registrations (user_id, activity_id) VALUES (?, ?)', [nextWaiting.user_id, activityId]);
        await run('DELETE FROM waiting_list WHERE id = ?', [nextWaiting.id]);
      }
      req.session.message = { type: 'success', text: 'המשתמש הוסר בהצלחה מהרשומים.' };
    } else if (listType === 'waiting') {
      await run('DELETE FROM waiting_list WHERE activity_id = ? AND user_id = ?', [activityId, userId]);
      req.session.message = { type: 'success', text: 'המשתמש הוסר בהצלחה מרשימת ההמתנה.' };
    }
    
    return res.redirect('/admin');
  } catch (error) {
    return next(error);
  }
});

// GET-based delete for admin (used from past-activities page via link)
router.get('/admin/activities/delete-get', requireAdmin, async (req, res, next) => {
  try {
    const activityId = Number(req.query.activityId);
    const redirectTo = req.query.redirectTo || '/admin';
    console.log('[DELETE-GET] activityId:', activityId, '| user:', req.session?.user?.email);

    const activity = await get('SELECT * FROM activities WHERE id = ?', [activityId]);
    if (activity) {
      await run('DELETE FROM activities WHERE id = ?', [activityId]);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const activityDate = new Date(activity.activity_date);
      const isPast = activityDate < today;

      if (!isPast) {
        const updateMessage = `עדכון חשוב: הפעילות "${activity.name}" שתוכננה לתאריך ${formatDate(activity.activity_date)} בשעה ${activity.activity_time} בוטלה. עמכם הסליחה.`;
        await run(
          'INSERT INTO community_posts (user_id, post_type, content) VALUES (?, ?, ?)',
          [req.session.user.id, 'עדכון', updateMessage]
        );
        req.session.message = { type: 'success', text: 'הפעילות בוטלה ונמחקה. פורסם עדכון בלוח הקהילה.' };
      } else {
        req.session.message = { type: 'success', text: 'הפעילות הקודמת נמחקה בהצלחה.' };
      }
    } else {
      req.session.message = { type: 'error', text: 'הפעילות לא נמצאה.' };
    }

    return res.redirect(redirectTo);
  } catch (error) {
    return next(error);
  }
});

router.post('/admin/activities/delete', requireAdmin, async (req, res, next) => {
  try {
    const activityId = Number(req.body.activityId);
    const redirectTo = req.body.redirectTo || '/admin';
    console.log('[DELETE] activityId:', activityId, '| redirectTo:', redirectTo, '| user:', req.session?.user?.email);

    const activity = await get('SELECT * FROM activities WHERE id = ?', [activityId]);
    if (activity) {
      await run('DELETE FROM activities WHERE id = ?', [activityId]);

      // Only post a community update for future activities that are being cancelled
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const activityDate = new Date(activity.activity_date);
      const isPast = activityDate < today;

      if (!isPast) {
        const updateMessage = `עדכון חשוב: הפעילות "${activity.name}" שתוכננה לתאריך ${formatDate(activity.activity_date)} בשעה ${activity.activity_time} בוטלה. עמכם הסליחה.`;
        await run(
          'INSERT INTO community_posts (user_id, post_type, content) VALUES (?, ?, ?)',
          [req.session.user.id, 'עדכון', updateMessage]
        );
        req.session.message = { type: 'success', text: 'הפעילות בוטלה ונמחקה. פורסם עדכון בלוח הקהילה.' };
      } else {
        req.session.message = { type: 'success', text: 'הפעילות הקודמת נמחקה בהצלחה.' };
      }
    } else {
      req.session.message = { type: 'error', text: 'הפעילות לא נמצאה.' };
    }

    return res.redirect(redirectTo);
  } catch (error) {
    return next(error);
  }
});

router.post('/admin/comments/delete', requireAdmin, async (req, res, next) => {
  try {
    const ratingId = Number(req.body.ratingId);
    const redirectTo = req.body.redirectTo || '/past-activities';
    await run('DELETE FROM activity_ratings WHERE id = ?', [ratingId]);
    req.session.message = { type: 'success', text: 'התגובה נמחקה בהצלחה.' };
    return res.redirect(redirectTo);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
