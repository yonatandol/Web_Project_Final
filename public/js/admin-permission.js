document.addEventListener('DOMContentLoaded', () => {
  const role = localStorage.getItem('role');

  if (role !== 'admin') {
    alert('אין לך הרשאה להיכנס לעמוד ניהול');
    window.location.href = 'login.html';
  }
});