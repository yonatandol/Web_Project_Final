const express = require('express');
const { all } = require('../database/db');
const { layout, escapeHtml, requireLogin, isFutureDate, formatDate } = require('./helpers');

const router = express.Router();

router.get('/', (req, res) => {
  const joinSection = req.session.user
    ? ''
    : `
      <section class="join-section">
        <a href="/register" class="cta-btn">להצטרפות לקהילה</a>
      </section>
    `;

  res.send(layout(req, 'בית', `
    <section class="hero"></section>
    ${joinSection}
    <section class="info-section">
      <div class="info-grid">
        <div class="info-card">
          <h3>מהו מקום ביער?</h3>
          <p>
            מקום ביער הוא מרחב פיזי-קהילתי עצמאי, המשמש תשתית תומכת
            לפעילות טיפולית ושיקומית קיימת, ואינו גוף טיפולי בפני עצמו.
            המרחב מיועד לאירוח והפעלת פעילויות מטעם אגף השיקום במשרד הביטחון,
            רשויות מקומיות ומועצות אזוריות, וכן עמותות וארגונים הפועלים בתחום
            השכול, השיקום והקהילה. הפעלת המרחב נעשית על ידי יוזמי אתנחתא,
            תוך הסתייעות ברשויות מקומיות ובעמותה או עמותות שותפות, ובליווי
            אנשי מקצוע מוסמכים בהתאם לאופי הפעילות.
          </p>
        </div>
        <div class="info-card">
          <h3>החזון שלנו</h3>
          <p>
            המיזם נולד מתוך שליחות אישית של הורים שכולים ומתוך הבנה
            ששיקום אינו תהליך חד-פעמי. אנו מאמינים שלקהילה יש תפקיד מרכזי
            בתהליך ההחלמה, ביצירת חוסן אישי וחברתי ובהענקת תחושת שייכות
            וביטחון לאורך זמן.
          </p>
        </div>
        <div class="info-card">
          <h3>מה יש במרחב?</h3>
          <p>
            המרחב כולל פעילויות טיפוליות ושיקומיות, סדנאות, מעגלי תמיכה,
            מפגשים חברתיים, פינות ישיבה בטבע, וחיבור לקהילה תומכת וחמה.
            כל זאת בסביבה נעימה שמאפשרת תהליך אישי וקבוצתי.
          </p>
        </div>
      </div>
    </section>
    <section class="photo-slider">
      <h2>רגעים מהקהילה</h2>
      <div class="slider-track">
        <img src="/images/hero1.jpg" alt="">
        <img src="/images/hero2.jpg" alt="">
        <img src="/images/hero3.jpg" alt="">
        <img src="/images/hero4.jpg" alt="">
        <img src="/images/hero5.jpg" alt="">
        <img src="/images/hero6.jpg" alt="">
        <img src="/images/hero7.jpg" alt="">
        <img src="/images/hero8.jpg" alt="">
        <img src="/images/hero9.jpg" alt="">
        <img src="/images/hero10.jpg" alt="">
        <img src="/images/hero1.jpg" alt="">
        <img src="/images/hero2.jpg" alt="">
        <img src="/images/hero3.jpg" alt="">
        <img src="/images/hero4.jpg" alt="">
        <img src="/images/hero5.jpg" alt="">
        <img src="/images/hero6.jpg" alt="">
        <img src="/images/hero7.jpg" alt="">
        <img src="/images/hero8.jpg" alt="">
        <img src="/images/hero9.jpg" alt="">
        <img src="/images/hero10.jpg" alt="">
      </div>
    </section>
  `));
});

router.get('/past-activities', async (req, res, next) => {
  try {
    const allActivities = await all("SELECT * FROM activities ORDER BY activity_date DESC, activity_time DESC");
    const pastActivities = allActivities.filter(a => !isFutureDate(a.activity_date, a.activity_time));

    const activitiesHtmlPromises = pastActivities.map(async (activity) => {
      const ratings = await all(
        `SELECT r.*, u.full_name 
         FROM activity_ratings r 
         JOIN users u ON r.user_id = u.id 
         WHERE r.activity_id = ?`, 
        [activity.id]
      );
      
      const ratingCount = ratings.length;
      const avgRating = ratingCount > 0 
        ? (ratings.reduce((sum, r) => sum + r.rating, 0) / ratingCount).toFixed(1) 
        : 0;

      let ratingsHtml = '';
      if (ratingCount > 0) {
        ratingsHtml += `<div class="activity-ratings-summary">
          <strong>דירוג קהילה:</strong> ${avgRating} מתוך 5 (${ratingCount} מדרגים)
        </div>`;
        const commentsList = ratings.filter(r => r.comment).map(r => `
          <div class="rating-comment-item">
            <div class="rating-stars">
              ${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}
            </div>
            <strong>${escapeHtml(r.full_name)}</strong>
            <p>${escapeHtml(r.comment)}</p>
            ${req.session?.user?.role === 'admin' ? `
              <form action="/admin/comments/delete" method="POST" class="inline-form" style="margin-top:10px; display:block;">
                <input type="hidden" name="ratingId" value="${r.id}">
                <button type="submit" class="cancel-btn btn-small" style="width:auto; font-size: 0.75rem; padding: 0.3rem 0.6rem; border-radius:4px;">מחיקת תגובה</button>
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
        <article class="my-activity-card">
          <h3>${escapeHtml(activity.name)}</h3>
          <p><strong>תאריך:</strong> ${escapeHtml(formatDate(activity.activity_date))}</p>
          <p><strong>שעה:</strong> ${escapeHtml(activity.activity_time)}</p>
          <p>${escapeHtml(activity.description)}</p>
          ${ratingsHtml || '<p style="color:#777;">טרם התקבלו דירוגים לפעילות זו.</p>'}
          ${req.session?.user?.role === 'admin' ? `
            <div style="margin-top: 15px; border-top: 1px dashed #d0c9bd; padding-top: 15px; text-align: left;">
              <a href="/admin/activities/delete-get?activityId=${activity.id}&redirectTo=/past-activities"
                 class="cancel-btn"
                 style="display:inline-block; width:auto; padding: 0.3rem 0.8rem; font-size: 0.85rem; text-decoration:none; border-radius:14px; cursor:pointer;">&#x1F5D1; מחיקת פעילות (מנהל)</a>
            </div>
          ` : ''}
        </article>
      `;
    });

    const activitiesHtmlArray = await Promise.all(activitiesHtmlPromises);
    const content = activitiesHtmlArray.length 
      ? `<div class="my-activities-list">${activitiesHtmlArray.join('')}</div>`
      : `<p class="empty-state">אין עדיין פעילויות קודמות להציג.</p>`;

    res.send(layout(req, 'פעילויות קודמות', `
      <main class="form-page">
        <section class="my-activities-section" style="max-width: 900px; margin: 0 auto 70px; padding: 0 20px;">
          <h1 style="color: #e8b4a0; text-align: center; margin-bottom: 40px; font-size: 42px;">פעילויות קודמות בקהילה</h1>
          ${content}
        </section>
      </main>
    `));
  } catch (error) {
    next(error);
  }
});

router.get('/community', requireLogin, async (req, res, next) => {
  try {
    const posts = await all(
      `SELECT community_posts.*, users.full_name
       FROM community_posts
       JOIN users ON users.id = community_posts.user_id
       ORDER BY community_posts.created_at DESC`
    );

    const postsHtml = posts.length
      ? posts.map(post => `
          <article class="post-card">
            <strong>${escapeHtml(post.post_type)}</strong>
            <p>${escapeHtml(post.content)}</p>
            <small>${escapeHtml(post.full_name)} · ${escapeHtml(post.created_at)}</small>
            ${(post.user_id === req.session.user.id || req.session.user.role === 'admin') ? `
              <form action="/community-posts/delete" method="POST" class="inline-form">
                <input type="hidden" name="postId" value="${post.id}">
                <button type="submit" class="cancel-btn">מחיקה</button>
              </form>
            ` : ''}
          </article>
        `).join('')
      : '<p class="empty-state">עדיין אין הודעות בלוח.</p>';

    res.send(layout(req, 'קהילה', `
      <main class="form-page">
        <section class="community-board">
          <h1>לוח הודעות קהילתי</h1>
          <form action="/community-posts/create" method="POST" class="compact-form">
            <label>סוג הודעה:</label>
            <select name="postType" required>
              <option value="">בחרו...</option>
              <option value="שאלה">שאלה</option>
              <option value="עדכון">עדכון</option>
              <option value="בקשה">בקשה</option>
              <option value="מציאה/אבידה">מציאה/אבידה</option>
            </select>
            <label>הודעה קצרה:</label>
            <textarea name="content" maxlength="220" required></textarea>
            <button type="submit">פרסום הודעה</button>
          </form>
          <div class="posts-list">${postsHtml}</div>
        </section>
      </main>
    `));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
