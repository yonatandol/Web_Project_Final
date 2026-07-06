const path = require('path');
const express = require('express');
const session = require('express-session');
const { initializeDatabase, get, run } = require('./database/db');
const { hashPassword, layout } = require('./routes/helpers');

const mainRoutes = require('./routes/main');
const authRoutes = require('./routes/auth');
const activityRoutes = require('./routes/activities');
const communityPostRoutes = require('./routes/communityPosts');
const ratingRoutes = require('./routes/ratings');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'makom-bayaar-development-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax'
  }
}));

app.get('/index.html', (req, res) => res.redirect('/'));
app.get('/activities.html', (req, res) => res.redirect('/activities'));
app.get('/my-activities.html', (req, res) => res.redirect('/my-activities'));
app.get('/community.html', (req, res) => res.redirect(req.session.user ? '/community' : '/register'));
app.get('/login.html', (req, res) => res.redirect('/login'));
app.get('/admin.html', (req, res) => res.redirect('/admin'));

app.use(mainRoutes);
app.use(authRoutes);
app.use(activityRoutes);
app.use(communityPostRoutes);
app.use(ratingRoutes);
app.use(express.static(path.join(__dirname, 'public')));

app.get('/favicon.ico', (req, res) => res.status(204).end());

app.use((req, res) => {
  res.status(404).send(layout(req, 'העמוד לא נמצא', '<main style="text-align:center; padding: 2rem;"><h1>העמוד לא נמצא</h1><p>העמוד שחיפשת אינו קיים.</p></main>'));
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).send(layout(req, 'שגיאה', '<main style="text-align:center; padding: 2rem;"><h1>אירעה שגיאה בשרת</h1></main>'));
});

async function seedAdminUser() {
  const adminEmail = 'admin@atnachta.org';
  const admin = await get('SELECT id FROM users WHERE email = ?', [adminEmail]);
  if (!admin) {
    await run(
      `INSERT INTO users
        (full_name, email, phone, birth_date, city, password_hash, child_name, affiliation, loss_date, role)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'מנהל',
        adminEmail,
        '0500000000',
        '1980-01-01',
        'ירושלים',
        hashPassword('123456'),
        'ניהול',
        'צה"ל',
        '2020-01-01',
        'admin'
      ]
    );
  }
}

initializeDatabase()
  .then(seedAdminUser)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running at http://localhost:${PORT}`);
    });
  })
  .catch(error => {
    console.error('Failed to initialize the server:', error);
    process.exit(1);
  });
