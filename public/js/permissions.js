document.addEventListener('DOMContentLoaded', () => {
  const role = localStorage.getItem('role');
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

  const adminLink = document.getElementById('adminLink');
  const logoutLink = document.getElementById('logoutLink');
  const loginLink = document.getElementById('loginLink');
  const nav = document.querySelector('header nav');
  const registerLink =
    document.getElementById('registerLink') ||
    document.querySelector('a[href="community.html"]');

  let myActivitiesLink = document.getElementById('myActivitiesLink');
  if (!myActivitiesLink && nav) {
    myActivitiesLink = document.createElement('a');
    myActivitiesLink.href = 'my-activities.html';
    myActivitiesLink.id = 'myActivitiesLink';
    myActivitiesLink.textContent = 'הפעילויות שלי';
    myActivitiesLink.style.display = 'none';
    nav.insertBefore(myActivitiesLink, loginLink || logoutLink || adminLink || null);
  }

  if (adminLink) {
    adminLink.style.display = role === 'admin' ? 'inline-block' : 'none';
  }

  if (isLoggedIn) {
    if (logoutLink) logoutLink.style.display = 'inline-block';
    if (loginLink) loginLink.style.display = 'none';
    if (registerLink) registerLink.style.display = 'none';
    if (myActivitiesLink) myActivitiesLink.style.display = 'inline-block';
    const joinSection = document.querySelector('.join-section');
    if (joinSection) joinSection.style.display = 'none';
  } else {
    if (logoutLink) logoutLink.style.display = 'none';
    if (loginLink) loginLink.style.display = 'inline-block';
    if (registerLink) registerLink.style.display = 'inline-block';
    if (myActivitiesLink) myActivitiesLink.style.display = 'none';
  }

  if (logoutLink) {
    logoutLink.addEventListener('click', (e) => {
      e.preventDefault();

      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('role');
      localStorage.removeItem('currentUser');

      alert('התנתקת בהצלחה');
      window.location.href = 'login.html';
    });
  }
});
