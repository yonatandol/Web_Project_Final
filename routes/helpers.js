const crypto = require('crypto');

const cities = [
  'אבו גוש', 'אבו סנאן', 'אופקים', 'אור יהודה', 'אור עקיבא', 'אילת',
  'אלעד', 'אריאל', 'אשדוד', 'אשקלון', 'באר יעקב', 'באר שבע', 'בית שאן',
  'בית שמש', 'ביתר עילית', 'בני ברק', 'בנימינה-גבעת עדה', 'בת ים',
  'גבעת שמואל', 'גבעתיים', 'גדרה', 'גן יבנה', 'דימונה', 'הוד השרון',
  'הרצליה', 'זכרון יעקב', 'חדרה', 'חולון', 'חיפה', 'טבריה', 'טייבה',
  'טירה', 'טירת כרמל', 'יבנה', 'יהוד-מונוסון', 'יקנעם עילית', 'ירוחם',
  'ירושלים', 'כפר יונה', 'כפר סבא', 'כפר קאסם', 'כרמיאל', 'לוד',
  'מגדל העמק', 'מודיעין-מכבים-רעות', 'מודיעין עילית', 'מעלה אדומים',
  'מעלות-תרשיחא', 'מצפה רמון', 'נהריה', 'נס ציונה', 'נצרת', 'נוף הגליל',
  'נשר', 'נתיבות', 'נתניה', "סח'נין", 'עכו', 'עפולה', 'ערד', 'פתח תקווה',
  'צפת', 'קדימה-צורן', 'קריית אונו', 'קריית אתא', 'קריית ביאליק',
  'קריית גת', 'קריית ים', 'קריית מוצקין', 'קריית מלאכי', 'קריית שמונה',
  'ראש העין', 'ראשון לציון', 'רחובות', 'רמלה', 'רמת גן', 'רמת השרון',
  'רעננה', 'שדרות', 'שוהם', 'תל אביב-יפו'
];

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function todayString() {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-');
}

function isFutureDate(value) {
  return isValidDate(value) && value > todayString();
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return dateStr;
}

function requireLogin(req, res, next) {
  if (!req.session.user) {
    req.session.message = { type: 'error', text: 'יש להתחבר כדי לבצע את הפעולה.' };
    return res.redirect('/login');
  }
  return next();
}

function requireAdmin(req, res, next) {
  console.log('[requireAdmin] user:', req.session?.user?.email, '| role:', req.session?.user?.role);
  if (!req.session.user || req.session.user.role !== 'admin') {
    req.session.message = { type: 'error', text: 'אין לך הרשאה לעמוד הניהול.' };
    return res.redirect('/login');
  }
  return next();
}

function consumeMessage(req) {
  const message = req.session.message;
  delete req.session.message;
  return message;
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function layout(req, title, content) {
  const user = req.session.user;
  const message = consumeMessage(req);
  const nav = user
    ? `
      <a href="/">בית</a>
      <div class="dropdown">
        <button class="dropbtn">פעילויות ▼</button>
        <div class="dropdown-content">
          <a href="/activities">לוח פעילויות</a>
          <a href="/past-activities">פעילויות קודמות</a>
          <a href="/my-activities">הפעילויות שלי</a>
        </div>
      </div>
      <a href="/community">קהילה</a>
      ${user.role === 'admin' ? '<a href="/admin">ניהול</a>' : ''}
      <form action="/logout" method="POST" class="nav-form"><button type="submit">התנתקות</button></form>
    `
    : `
      <a href="/">בית</a>
      <div class="dropdown">
        <button class="dropbtn">פעילויות ▼</button>
        <div class="dropdown-content">
          <a href="/activities">לוח פעילויות</a>
          <a href="/past-activities">פעילויות קודמות</a>
        </div>
      </div>
      <a href="/register">הרשמה</a>
      <a href="/login">התחברות</a>
    `;

  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)} - מקום ביער</title>
  <link rel="stylesheet" href="/css/style.css">
  <link href="https://fonts.googleapis.com/css2?family=Assistant:wght@300;400;600;700&family=Heebo:wght@300;400;500;700&display=swap" rel="stylesheet">
</head>
<body>
  <header>
    <div class="logo">מקום ביער</div>
    <nav>${nav}</nav>
  </header>
  ${message ? `<p class="server-message ${message.type}">${escapeHtml(message.text)}</p>` : ''}
  ${content}
  <footer><p>© 2026 מקום ביער</p></footer>
</body>
</html>`;
}

module.exports = {
  cities,
  hashPassword,
  isValidEmail,
  isValidDate,
  isFutureDate,
  todayString,
  formatDate,
  requireLogin,
  requireAdmin,
  layout,
  escapeHtml
};
