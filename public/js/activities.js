document.addEventListener('DOMContentLoaded', () => {
  const calendar = document.getElementById('calendar');
  const calendarTitle = document.getElementById('calendarTitle');
  const prevMonthBtn = document.getElementById('prevMonth');
  const nextMonthBtn = document.getElementById('nextMonth');
  const myActivitiesList = document.getElementById('myActivitiesList');

  let currentYear = 2026;
  let currentMonth = 4;

  const monthNames = [
    'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
    'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'
  ];

  const defaultActivities = [
    {
      id: 1,
      name: 'מעגל תמיכה בערב',
      date: '2026-05-07',
      time: '18:00',
      description: 'מפגש שיח פתוח בקבוצה קטנה.',
      capacity: 2
    },
    {
      id: 2,
      name: 'סדנת ציור טיפולית',
      date: '2026-05-12',
      time: '17:00',
      description: 'יצירה ככלי להתמודדות רגשית.',
      capacity: 2
    },
    {
      id: 3,
      name: 'טיול קהילתי בשבת',
      date: '2026-05-21',
      time: '10:00',
      description: 'פעילות קלילה בטבע.',
      capacity: 2
    }
  ];

  function getCurrentUser() {
    return JSON.parse(localStorage.getItem('currentUser'));
  }

  function userKey(prefix, email) {
    return `${prefix}_${email}`;
  }

  function getAllActivities() {
    const savedActivities = JSON.parse(localStorage.getItem('activities')) || [];
    const formattedSavedActivities = savedActivities.map((activity, index) => ({
      id: activity.id || 100 + index,
      name: activity.name,
      date: activity.date,
      time: activity.time,
      description: activity.description,
      capacity: Number(activity.capacity) || 10
    }));

    return [...defaultActivities, ...formattedSavedActivities];
  }

  function getRegistrations() {
    return JSON.parse(localStorage.getItem('activityRegistrations')) || {};
  }

  function saveRegistrations(registrations) {
    localStorage.setItem('activityRegistrations', JSON.stringify(registrations));
  }

  function getWaitingLists() {
    return JSON.parse(localStorage.getItem('activityWaitingLists')) || {};
  }

  function saveWaitingLists(waitingLists) {
    localStorage.setItem('activityWaitingLists', JSON.stringify(waitingLists));
  }

  function getRegisteredIds(email) {
    return JSON.parse(localStorage.getItem(userKey('registeredActivities', email))) || [];
  }

  function saveRegisteredIds(email, ids) {
    localStorage.setItem(userKey('registeredActivities', email), JSON.stringify(ids));
  }

  function getWaitingIds(email) {
    return JSON.parse(localStorage.getItem(userKey('waitingActivities', email))) || [];
  }

  function saveWaitingIds(email, ids) {
    localStorage.setItem(userKey('waitingActivities', email), JSON.stringify(ids));
  }

  function getRatings() {
    return JSON.parse(localStorage.getItem('activityRatings')) || {};
  }

  function saveRatings(ratings) {
    localStorage.setItem('activityRatings', JSON.stringify(ratings));
  }

  function getActivityStatus(activity, currentUser) {
    const registrations = getRegistrations();
    const waitingLists = getWaitingLists();
    const registeredUsers = registrations[activity.id] || [];
    const waitingUsers = waitingLists[activity.id] || [];
    const isRegistered = currentUser && registeredUsers.some(user => user.email === currentUser.email);
    const isWaiting = currentUser && waitingUsers.some(user => user.email === currentUser.email);
    const isFull = registeredUsers.length >= activity.capacity;

    return { registeredUsers, waitingUsers, isRegistered, isWaiting, isFull };
  }

  function syncUserLists(email) {
    const registrations = getRegistrations();
    const waitingLists = getWaitingLists();
    const registeredIds = Object.keys(registrations)
      .filter(id => registrations[id].some(user => user.email === email))
      .map(Number);
    const waitingIds = Object.keys(waitingLists)
      .filter(id => waitingLists[id].some(user => user.email === email))
      .map(Number);

    saveRegisteredIds(email, registeredIds);
    saveWaitingIds(email, waitingIds);
  }

  function joinActivity(activity) {
    const currentUser = getCurrentUser();
    if (!currentUser) {
      alert('יש להתחבר לפני הרשמה לפעילות.');
      window.location.href = 'login.html';
      return;
    }

    const registrations = getRegistrations();
    const waitingLists = getWaitingLists();
    const registeredUsers = registrations[activity.id] || [];
    const waitingUsers = waitingLists[activity.id] || [];

    if (registeredUsers.some(user => user.email === currentUser.email)) return;

    if (registeredUsers.length >= activity.capacity) {
      if (!waitingUsers.some(user => user.email === currentUser.email)) {
        waitingUsers.push(currentUser);
        waitingLists[activity.id] = waitingUsers;
        saveWaitingLists(waitingLists);
        syncUserLists(currentUser.email);
      }
      alert('הפעילות מלאה. הצטרפת לרשימת ההמתנה.');
      return;
    }

    registrations[activity.id] = [...registeredUsers, currentUser];
    waitingLists[activity.id] = waitingUsers.filter(user => user.email !== currentUser.email);
    saveRegistrations(registrations);
    saveWaitingLists(waitingLists);
    syncUserLists(currentUser.email);
    alert('נרשמת בהצלחה לפעילות.');
  }

  function leaveActivity(activity) {
    const currentUser = getCurrentUser();
    if (!currentUser) return;

    const registrations = getRegistrations();
    const waitingLists = getWaitingLists();
    const registeredUsers = registrations[activity.id] || [];
    const waitingUsers = waitingLists[activity.id] || [];
    const wasRegistered = registeredUsers.some(user => user.email === currentUser.email);

    registrations[activity.id] = registeredUsers.filter(user => user.email !== currentUser.email);
    waitingLists[activity.id] = waitingUsers.filter(user => user.email !== currentUser.email);

    if (wasRegistered && waitingLists[activity.id].length) {
      const promotedUser = waitingLists[activity.id].shift();
      registrations[activity.id].push(promotedUser);
      syncUserLists(promotedUser.email);
    }

    saveRegistrations(registrations);
    saveWaitingLists(waitingLists);
    syncUserLists(currentUser.email);
    alert(wasRegistered ? 'ההרשמה בוטלה.' : 'הוסרת מרשימת ההמתנה.');
  }

  function renderRating(activity, currentUser) {
    if (!currentUser) return '';

    const activityDate = new Date(`${activity.date}T${activity.time || '00:00'}`);
    const hasEnded = activityDate < new Date();
    const status = getActivityStatus(activity, currentUser);
    if (!hasEnded || !status.isRegistered) return '';

    const ratings = getRatings();
    const existingRating = (ratings[activity.id] || []).find(item => item.email === currentUser.email);

    return `
      <form class="rating-form" data-id="${activity.id}">
        <label>דירוג פעילות:</label>
        <select class="rating-score" required>
          <option value="">בחרו</option>
          <option value="1" ${existingRating?.score === 1 ? 'selected' : ''}>1</option>
          <option value="2" ${existingRating?.score === 2 ? 'selected' : ''}>2</option>
          <option value="3" ${existingRating?.score === 3 ? 'selected' : ''}>3</option>
          <option value="4" ${existingRating?.score === 4 ? 'selected' : ''}>4</option>
          <option value="5" ${existingRating?.score === 5 ? 'selected' : ''}>5</option>
        </select>
        <textarea class="rating-comment" maxlength="160" placeholder="תגובה קצרה">${existingRating?.comment || ''}</textarea>
        <button type="submit">שמירת דירוג</button>
      </form>
    `;
  }

  function activityCardHtml(activity, currentUser) {
    const role = localStorage.getItem('role');
    const status = getActivityStatus(activity, currentUser);
    const spotsLeft = Math.max(activity.capacity - status.registeredUsers.length, 0);
    const buttonText = status.isRegistered
      ? 'Cancel / Leave'
      : status.isWaiting
        ? 'Cancel Waiting'
        : status.isFull
          ? 'Join Waiting List'
          : 'Join / Register';
    const buttonClass = status.isRegistered || status.isWaiting ? 'cancel-btn' : 'register-btn';

    return `
      <strong>${activity.name}</strong>
      <span>${activity.time}</span>
      <small>${activity.description}</small>
      <small>מקומות פנויים: ${spotsLeft} מתוך ${activity.capacity}</small>
      <button class="${buttonClass}" data-id="${activity.id}">
        ${buttonText}
      </button>
      ${renderRating(activity, currentUser)}
      ${
        role === 'admin'
          ? `
            <div class="registered-users">
              <strong>נרשמו:</strong>
              ${
                status.registeredUsers.length
                  ? status.registeredUsers.map(user => `
                      <p>${user.fullName || 'שם לא קיים'}<br>${user.phone || 'טלפון לא קיים'}</p>
                    `).join('')
                  : '<p>אין נרשמים</p>'
              }
              <strong>רשימת המתנה:</strong>
              ${
                status.waitingUsers.length
                  ? status.waitingUsers.map(user => `<p>${user.fullName || user.email}</p>`).join('')
                  : '<p>אין ממתינים</p>'
              }
            </div>
          `
          : ''
      }
    `;
  }

  function renderCalendar() {
    if (!calendar || !calendarTitle) return;
    calendar.innerHTML = '';
    calendarTitle.textContent = `${monthNames[currentMonth]} ${currentYear}`;

    const activities = getAllActivities();
    const currentUser = getCurrentUser();
    const daysNames = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

    daysNames.forEach(day => {
      const dayName = document.createElement('div');
      dayName.className = 'calendar-day-name';
      dayName.textContent = day;
      calendar.appendChild(dayName);
    });

    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
      const emptyCell = document.createElement('div');
      emptyCell.className = 'calendar-cell empty';
      calendar.appendChild(emptyCell);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const cell = document.createElement('div');
      cell.className = 'calendar-cell';

      const dayNumber = document.createElement('div');
      dayNumber.className = 'day-number';
      dayNumber.textContent = day;
      cell.appendChild(dayNumber);

      const dateString =
        `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      activities
        .filter(activity => activity.date === dateString)
        .forEach(activity => {
          const status = getActivityStatus(activity, currentUser);
          const activityDiv = document.createElement('div');
          activityDiv.className = status.isRegistered
            ? 'calendar-activity registered'
            : status.isWaiting
              ? 'calendar-activity waiting'
              : 'calendar-activity';
          activityDiv.innerHTML = activityCardHtml(activity, currentUser);
          cell.appendChild(activityDiv);
        });

      calendar.appendChild(cell);
    }
  }

  function renderMyActivities() {
    if (!myActivitiesList) return;

    const currentUser = getCurrentUser();
    if (!currentUser) {
      myActivitiesList.innerHTML = '<p class="empty-state">יש להתחבר כדי לראות את הפעילויות שלך.</p>';
      return;
    }

    syncUserLists(currentUser.email);
    const registeredIds = getRegisteredIds(currentUser.email);
    const waitingIds = getWaitingIds(currentUser.email);
    const activities = getAllActivities().filter(activity =>
      registeredIds.includes(activity.id) || waitingIds.includes(activity.id)
    );

    myActivitiesList.innerHTML = activities.length
      ? ''
      : '<p class="empty-state">עדיין לא נרשמת לפעילויות.</p>';

    activities.forEach(activity => {
      const status = getActivityStatus(activity, currentUser);
      const card = document.createElement('article');
      card.className = status.isWaiting ? 'my-activity-card waiting' : 'my-activity-card';
      card.innerHTML = `
        <h3>${activity.name}</h3>
        <p><strong>תאריך:</strong> ${activity.date}</p>
        <p><strong>שעה:</strong> ${activity.time}</p>
        <p>${activity.description}</p>
        <p><strong>סטטוס:</strong> ${status.isWaiting ? 'ברשימת המתנה' : 'רשום/ה'}</p>
        <button class="cancel-btn" data-id="${activity.id}">Cancel / Leave</button>
        ${renderRating(activity, currentUser)}
      `;
      myActivitiesList.appendChild(card);
    });
  }

  if (calendar) renderCalendar();
  if (myActivitiesList) renderMyActivities();

  if (prevMonthBtn) {
    prevMonthBtn.addEventListener('click', () => {
      currentMonth--;
      if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
      }
      renderCalendar();
    });
  }

  if (nextMonthBtn) {
    nextMonthBtn.addEventListener('click', () => {
      currentMonth++;
      if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
      }
      renderCalendar();
    });
  }

  document.addEventListener('click', e => {
    if (!e.target.classList.contains('register-btn') && !e.target.classList.contains('cancel-btn')) return;
    if (e.target.classList.contains('delete-post-btn')) return;

    const activityId = Number(e.target.dataset.id);
    const activity = getAllActivities().find(item => item.id === activityId);
    if (!activity) return;

    if (e.target.classList.contains('cancel-btn')) {
      leaveActivity(activity);
    } else {
      joinActivity(activity);
    }

    renderCalendar();
    renderMyActivities();
  });

  document.addEventListener('submit', e => {
    if (!e.target.classList.contains('rating-form')) return;
    e.preventDefault();

    const currentUser = getCurrentUser();
    if (!currentUser) return;

    const activityId = Number(e.target.dataset.id);
    const score = Number(e.target.querySelector('.rating-score').value);
    const comment = e.target.querySelector('.rating-comment').value.trim();

    if (!score || score < 1 || score > 5) {
      alert('יש לבחור דירוג בין 1 ל-5.');
      return;
    }

    const ratings = getRatings();
    const activityRatings = (ratings[activityId] || []).filter(item => item.email !== currentUser.email);
    activityRatings.push({
      email: currentUser.email,
      name: currentUser.fullName || currentUser.email,
      score,
      comment,
      createdAt: Date.now()
    });
    ratings[activityId] = activityRatings;
    saveRatings(ratings);
    alert('הדירוג נשמר. תודה!');
    renderCalendar();
    renderMyActivities();
  });
});
