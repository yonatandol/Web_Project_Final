document.addEventListener('DOMContentLoaded', () => {
  const communityForm = document.getElementById('communityForm');
  const loginForm = document.getElementById('loginForm');
  const postForm = document.getElementById('postForm');
  const communityBoard = document.getElementById('communityBoard');
  const postsList = document.getElementById('postsList');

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

  function getUsers() {
    return JSON.parse(localStorage.getItem('users')) || [];
  }

  function setUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
  }

  function setCurrentUser(user, role = 'user') {
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('role', role);
    localStorage.setItem('currentUser', JSON.stringify(user));
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function isValidDate(value) {
    if (!value) return false;
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return false;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);

    return (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    );
  }

  function todayString() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function isFutureDate(value) {
    return isValidDate(value) && value > todayString();
  }

  function showMessage(element, text, color = 'red') {
    element.textContent = text;
    element.style.color = color;
  }

  function clearErrors(form) {
    form.querySelectorAll('.input-error').forEach(input => input.classList.remove('input-error'));
  }

  function resetFormMessage(message) {
    if (!message) return;
    message.textContent = '';
    message.style.color = '';
  }

  function markError(input) {
    if (input) input.classList.add('input-error');
  }

  if (communityForm) {
    if (localStorage.getItem('isLoggedIn') === 'true') {
      communityForm.style.display = 'none';
      const title = document.querySelector('.form-page h1');
      if (title) title.textContent = 'קהילה';
    }

    const lossDateInput = document.getElementById('lossDate');
    if (lossDateInput) {
      lossDateInput.max = todayString();
    }

    const birthDateInput = document.getElementById('birthDate');
    if (birthDateInput) {
      birthDateInput.max = todayString();
    }

    communityForm.querySelectorAll('input, select, textarea').forEach(field => {
      field.addEventListener('input', () => {
        field.classList.remove('input-error');
        resetFormMessage(document.getElementById('formMessage'));
      });

      field.addEventListener('change', () => {
        field.classList.remove('input-error');
        resetFormMessage(document.getElementById('formMessage'));
      });
    });

    communityForm.addEventListener('submit', e => {
      e.preventDefault();
      clearErrors(communityForm);
      resetFormMessage(document.getElementById('formMessage'));

      const fullName = document.getElementById('fullName');
      const phone = document.getElementById('phone');
      const email = document.getElementById('email');
      const birthDate = document.getElementById('birthDate');
      const city = document.getElementById('city');
      const password = document.getElementById('password');
      const confirm = document.getElementById('confirmPassword');
      const childName = document.getElementById('childName');
      const affiliation = document.getElementById('affiliation');
      const lossDate = document.getElementById('lossDate');
      const message = document.getElementById('formMessage');

      const requiredFields = [fullName, phone, email, birthDate, city, password, confirm, childName, affiliation, lossDate];
      const emptyField = requiredFields.find(field => !field.value.trim());

      if (emptyField) {
        markError(emptyField);
        showMessage(message, 'יש למלא את כל שדות החובה.');
        return;
      }

      if (!isValidEmail(email.value.trim())) {
        markError(email);
        showMessage(message, 'כתובת האימייל אינה תקינה.');
        return;
      }

      if (!/^0\d{9}$/.test(phone.value.trim())) {
        markError(phone);
        showMessage(message, 'מספר הטלפון אינו תקין. יש להזין 10 ספרות שמתחילות ב-0.');
        return;
      }

      if (!isValidDate(birthDate.value)) {
        markError(birthDate);
        showMessage(message, 'יש לבחור תאריך לידה תקין.');
        return;
      }

      if (isFutureDate(birthDate.value)) {
        markError(birthDate);
        showMessage(message, 'תאריך הלידה לא יכול להיות תאריך עתידי.');
        return;
      }

      if (password.value.length < 6) {
        markError(password);
        showMessage(message, 'הסיסמה חייבת להכיל לפחות 6 תווים.');
        return;
      }

      if (password.value !== confirm.value) {
        markError(confirm);
        showMessage(message, 'הסיסמאות אינן תואמות.');
        return;
      }

      if (!isValidDate(lossDate.value)) {
        markError(lossDate);
        showMessage(message, 'יש לבחור תאריך תקין.');
        return;
      }

      if (isFutureDate(lossDate.value)) {
        markError(lossDate);
        showMessage(message, 'תאריך הנפילה לא יכול להיות תאריך עתידי.');
        return;
      }

      if (!cities.includes(city.value)) {
        markError(city);
        showMessage(message, 'יש לבחור עיר מגורים מתוך הרשימה.');
        return;
      }

      const users = getUsers();
      if (users.some(user => user.email === email.value.trim())) {
        markError(email);
        showMessage(message, 'משתמש עם האימייל הזה כבר קיים.');
        return;
      }

      const newUser = {
        fullName: fullName.value.trim(),
        phone: phone.value.trim(),
        email: email.value.trim(),
        birthDate: birthDate.value,
        city: city.value,
        password: password.value,
        childName: childName.value.trim(),
        affiliation: affiliation.value,
        lossDate: lossDate.value
      };

      users.push(newUser);
      setUsers(users);
      setCurrentUser(newUser);

      showMessage(message, 'נרשמת בהצלחה. מעבירים אותך לפעילויות...', 'green');
      setTimeout(() => {
        window.location.href = 'activities.html';
      }, 700);
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', e => {
      e.preventDefault();
      clearErrors(loginForm);

      const email = document.getElementById('email');
      const pass = document.getElementById('password');
      const message = document.getElementById('loginMessage');
      const users = getUsers();

      if (!email.value.trim() || !pass.value) {
        if (!email.value.trim()) markError(email);
        if (!pass.value) markError(pass);
        showMessage(message, 'יש למלא אימייל וסיסמה.');
        return;
      }

      if (!isValidEmail(email.value.trim())) {
        markError(email);
        showMessage(message, 'כתובת האימייל אינה תקינה.');
        return;
      }

      if (pass.value.length < 6 && !(email.value === 'admin@atnachta.org' && pass.value === '1234')) {
        markError(pass);
        showMessage(message, 'הסיסמה חייבת להכיל לפחות 6 תווים.');
        return;
      }

      if (email.value === 'admin@atnachta.org' && pass.value === '1234') {
        setCurrentUser({ fullName: 'מנהל', email: email.value }, 'admin');
        showMessage(message, 'התחברת כמנהל בהצלחה.', 'green');
        setTimeout(() => {
          window.location.href = 'admin.html';
        }, 700);
        return;
      }

      const currentUserData = users.find(user => user.email === email.value.trim() && user.password === pass.value);

      if (currentUserData) {
        setCurrentUser(currentUserData);
        showMessage(message, 'התחברת בהצלחה.', 'green');
        setTimeout(() => {
          window.location.href = 'activities.html';
        }, 700);
      } else {
        showMessage(message, 'פרטי ההתחברות שגויים.');
      }
    });
  }

  function getCurrentUser() {
    return JSON.parse(localStorage.getItem('currentUser'));
  }

  function getPosts() {
    return JSON.parse(localStorage.getItem('communityPosts')) || [];
  }

  function savePosts(posts) {
    localStorage.setItem('communityPosts', JSON.stringify(posts));
  }

  function renderPosts() {
    if (!postsList) return;
    const currentUser = getCurrentUser();
    const posts = getPosts().sort((a, b) => b.createdAt - a.createdAt);

    postsList.innerHTML = posts.length
      ? ''
      : '<p class="empty-state">עדיין אין הודעות בלוח.</p>';

    posts.forEach(post => {
      const card = document.createElement('article');
      card.className = 'post-card';
      const canEdit = currentUser && currentUser.email === post.authorEmail;

      card.innerHTML = `
        <strong>${post.type}</strong>
        <p>${post.text}</p>
        <small>${post.authorName} · ${new Date(post.createdAt).toLocaleDateString('he-IL')}</small>
        ${canEdit ? `
          <div class="post-actions">
            <button type="button" class="edit-post-btn" data-id="${post.id}">עריכה</button>
            <button type="button" class="delete-post-btn cancel-btn" data-id="${post.id}">מחיקה</button>
          </div>
        ` : ''}
      `;
      postsList.appendChild(card);
    });
  }

  if (communityBoard) {
    communityBoard.style.display = localStorage.getItem('isLoggedIn') === 'true' ? 'block' : 'none';
    renderPosts();
  }

  if (postForm) {
    postForm.addEventListener('submit', e => {
      e.preventDefault();
      const currentUser = getCurrentUser();
      const type = document.getElementById('postType');
      const text = document.getElementById('postText');
      const postMessage = document.getElementById('postMessage');

      if (!currentUser) {
        showMessage(postMessage, 'יש להתחבר כדי לפרסם הודעה.');
        return;
      }

      if (!type.value || !text.value.trim()) {
        showMessage(postMessage, 'יש לבחור סוג הודעה ולכתוב תוכן.');
        return;
      }

      const posts = getPosts();
      posts.push({
        id: Date.now(),
        type: type.value,
        text: text.value.trim(),
        authorEmail: currentUser.email,
        authorName: currentUser.fullName || currentUser.email,
        createdAt: Date.now()
      });
      savePosts(posts);
      postForm.reset();
      showMessage(postMessage, 'ההודעה פורסמה בהצלחה.', 'green');
      renderPosts();
    });
  }

  if (postsList) {
    postsList.addEventListener('click', e => {
      const currentUser = getCurrentUser();
      if (!currentUser) return;

      const id = Number(e.target.dataset.id);
      if (!id) return;

      const posts = getPosts();
      const post = posts.find(item => item.id === id);
      if (!post || post.authorEmail !== currentUser.email) return;

      if (e.target.classList.contains('delete-post-btn')) {
        savePosts(posts.filter(item => item.id !== id));
        renderPosts();
      }

      if (e.target.classList.contains('edit-post-btn')) {
        const updatedText = prompt('עריכת הודעה:', post.text);
        if (updatedText && updatedText.trim()) {
          post.text = updatedText.trim();
          savePosts(posts);
          renderPosts();
        }
      }
    });
  }
});
