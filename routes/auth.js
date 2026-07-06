const express = require('express');
const { run, get } = require('../database/db');
const {
  cities,
  hashPassword,
  isFutureDate,
  isValidDate,
  isValidEmail,
  layout,
  todayString,
  escapeHtml
} = require('./helpers');

const router = express.Router();

function cityOptions(selectedCity = '') {
  return cities
    .map(city => `<option value="${escapeHtml(city)}" ${city === selectedCity ? 'selected' : ''}>${escapeHtml(city)}</option>`)
    .join('');
}

router.get('/register', (req, res) => {
  const formData = req.session.registerFormData || {};
  const errors = req.session.registerErrors || {};
  delete req.session.registerFormData;
  delete req.session.registerErrors;

  const value = field => escapeHtml(formData[field] || '');
  const selected = (field, option) => formData[field] === option ? 'selected' : '';
  const errText = field => errors[field] ? `<span class="field-error">${escapeHtml(errors[field])}</span>` : '';

  res.send(layout(req, 'הרשמה', `
    <main class="form-page">
      <h1>הצטרפות לקהילה</h1>
      <form action="/register" method="POST">
        <label>שם מלא:</label>
        <input type="text" name="fullName" value="${value('fullName')}" required>
        ${errText('fullName')}

        <label>אימייל:</label>
        <input type="email" name="email" value="${value('email')}" placeholder="example@gmail.com" required>
        ${errText('email')}

        <label>טלפון:</label>
        <input type="text" name="phone" value="${value('phone')}" required>
        ${errText('phone')}

        <label>תאריך לידה:</label>
        <input type="date" name="birthDate" value="${value('birthDate')}" max="${todayString()}" lang="he" dir="rtl" required>
        ${errText('birthDate')}

        <label>עיר מגורים:</label>
        <select name="city" required>
          <option value="">בחרו עיר מגורים</option>
          ${cityOptions(formData.city)}
        </select>
        ${errText('city')}

        <label>סיסמה:</label>
        <input type="password" name="password" value="${value('password')}" minlength="6" required>
        ${errText('password')}

        <label>אישור סיסמה:</label>
        <input type="password" name="confirmPassword" value="${value('confirmPassword')}" minlength="6" required>
        ${errText('confirmPassword')}

        <label>שם הילד/ה:</label>
        <input type="text" name="childName" value="${value('childName')}" required>
        ${errText('childName')}

        <label>שיוך:</label>
        <select name="affiliation" required>
          <option value="">בחרו...</option>
          <option value="צה&quot;ל" ${selected('affiliation', 'צה"ל')}>צה"ל</option>
          <option value="נפגעי פעולות איבה" ${selected('affiliation', 'נפגעי פעולות איבה')}>נפגעי פעולות איבה</option>
        </select>
        ${errText('affiliation')}

        <label>תאריך נפילה:</label>
        <input type="date" name="lossDate" value="${value('lossDate')}" max="${todayString()}" lang="he" dir="rtl" required>
        ${errText('lossDate')}

        <button type="submit">שליחה</button>
      </form>
    </main>
  `));
});

router.post('/register', async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      phone,
      birthDate,
      city,
      password,
      confirmPassword,
      childName,
      affiliation,
      lossDate
    } = req.body;

    const errors = {};
    const fieldsToClear = [];

    const requiredMap = {
      fullName: 'שם מלא', email: 'אימייל', phone: 'טלפון', birthDate: 'תאריך לידה', 
      city: 'עיר מגורים', password: 'סיסמה', confirmPassword: 'אישור סיסמה', childName: 'שם הילד/ה', 
      affiliation: 'שיוך', lossDate: 'תאריך נפילה'
    };

    for (const [key, label] of Object.entries(requiredMap)) {
      if (!String(req.body[key] || '').trim()) {
        errors[key] = `יש למלא את השדה ${label}.`;
      }
    }

    if (!errors.email && !isValidEmail(email)) {
      errors.email = 'כתובת האימייל אינה תקינה.';
    }

    if (!errors.phone && !/^0\d{9}$/.test(phone)) {
      errors.phone = 'מספר הטלפון אינו תקין.';
    }

    if (!errors.password && password.length < 6) {
      errors.password = 'הסיסמה חייבת להכיל לפחות 6 תווים.';
    }

    if (!errors.confirmPassword && password !== confirmPassword) {
      errors.confirmPassword = 'הסיסמאות אינן תואמות.';
    }

    if (!errors.birthDate && (!isValidDate(birthDate) || isFutureDate(birthDate))) {
      errors.birthDate = 'יש לבחור תאריך לידה תקין שאינו עתידי.';
      fieldsToClear.push('birthDate');
    }

    if (!errors.lossDate && (!isValidDate(lossDate) || isFutureDate(lossDate))) {
      errors.lossDate = 'יש לבחור תאריך נפילה תקין שאינו עתידי.';
      fieldsToClear.push('lossDate');
    }

    if (!errors.city && !cities.includes(city)) {
      errors.city = 'יש לבחור עיר מגורים מתוך הרשימה.';
    }

    if (Object.keys(errors).length > 0) {
      req.session.registerFormData = { ...req.body };
      fieldsToClear.forEach(f => { req.session.registerFormData[f] = ''; });
      req.session.registerErrors = errors;
      req.session.message = { type: 'error', text: 'יש לתקן את השגיאות בטופס.' };
      return res.redirect('/register');
    }

    const existingUser = await get('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUser) {
      req.session.registerFormData = { ...req.body };
      req.session.registerErrors = { email: 'משתמש עם האימייל הזה כבר קיים.' };
      req.session.message = { type: 'error', text: 'שגיאה בהרשמה.' };
      return res.redirect('/register');
    }

    const result = await run(
      `INSERT INTO users
        (full_name, email, phone, birth_date, city, password_hash, child_name, affiliation, loss_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        fullName.trim(),
        email.trim(),
        phone.trim(),
        birthDate,
        city,
        hashPassword(password),
        childName.trim(),
        affiliation,
        lossDate
      ]
    );

    req.session.user = {
      id: result.id,
      fullName: fullName.trim(),
      email: email.trim(),
      role: 'user'
    };
    req.session.message = { type: 'success', text: 'נרשמת בהצלחה והתחברת אוטומטית.' };
    return res.redirect('/activities');
  } catch (error) {
    return next(error);
  }
});

router.get('/login', (req, res) => {
  if (req.query.logout === '1') {
    req.session.message = { type: 'success', text: 'התנתקת בהצלחה.' };
    return res.redirect('/login');
  }
  res.send(layout(req, 'התחברות', `
    <main class="form-page">
      <h1>התחברות</h1>
      <form action="/login" method="POST">
        <label>אימייל:</label>
        <input type="email" name="email" required>
        <label>סיסמה:</label>
        <input type="password" name="password" minlength="6" required>
        <button type="submit">התחברות</button>
      </form>
    </main>
  `));
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password || !isValidEmail(email)) {
      req.session.message = { type: 'error', text: 'יש להזין אימייל וסיסמה תקינים.' };
      return res.redirect('/login');
    }

    const user = await get('SELECT * FROM users WHERE email = ?', [email.trim()]);
    if (!user || user.password_hash !== hashPassword(password)) {
      req.session.message = { type: 'error', text: 'פרטי ההתחברות שגויים.' };
      return res.redirect('/login');
    }

    req.session.user = {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      role: user.role
    };
    req.session.message = { type: 'success', text: 'התחברת בהצלחה.' };
    return res.redirect('/activities');
  } catch (error) {
    return next(error);
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login?logout=1');
  });
});

module.exports = router;
