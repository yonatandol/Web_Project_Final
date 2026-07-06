document.addEventListener('DOMContentLoaded', () => {
  const activityForm = document.getElementById('activityForm');
  const list = document.getElementById('adminActivitiesList');

  let activities = JSON.parse(localStorage.getItem('activities')) || [];

  renderActivities();

  activityForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const capacity = Number(document.getElementById('activityCapacity').value);
    if (!capacity || capacity < 1) {
      alert('יש להזין מספר מקומות תקין.');
      return;
    }

    const activity = {
      id: Date.now(),
      name: document.getElementById('activityName').value.trim(),
      date: document.getElementById('activityDate').value,
      time: document.getElementById('activityTime').value,
      capacity,
      description: document.getElementById('activityDescription').value.trim()
    };

    activities.push(activity);
    localStorage.setItem('activities', JSON.stringify(activities));

    activityForm.reset();
    renderActivities();
  });

  function renderActivities() {
    list.innerHTML = '';

    activities.forEach((activity, index) => {
      const card = document.createElement('div');
      card.className = 'admin-activity-card';

      card.innerHTML = `
        <h4>${activity.name}</h4>
        <p><strong>תאריך:</strong> ${activity.date}</p>
        <p><strong>שעה:</strong> ${activity.time}</p>
        <p><strong>מספר מקומות:</strong> ${activity.capacity || 10}</p>
        <p>${activity.description}</p>
        <button onclick="deleteActivity(${index})">מחיקה</button>
      `;

      list.appendChild(card);
    });
  }

  window.deleteActivity = function(index) {
    activities.splice(index, 1);
    localStorage.setItem('activities', JSON.stringify(activities));
    renderActivities();
  };
});
