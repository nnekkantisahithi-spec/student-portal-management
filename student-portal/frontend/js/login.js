function showTab(tab) {
  document.getElementById('tabLogin').classList.toggle('active', tab === 'login');
  document.getElementById('tabRegister').classList.toggle('active', tab === 'register');
  document.getElementById('loginForm').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('registerForm').style.display = tab === 'register' ? 'block' : 'none';
  document.getElementById('msgBox').innerHTML = '';
}

function showMessage(text, type = 'error') {
  const box = document.getElementById('msgBox');
  box.innerHTML = `<div class="${type === 'error' ? 'error-msg' : 'success-msg'}">${text}</div>`;
}

function redirectForRole(role) {
  if (role === 'student') window.location.href = 'student.html';
  else if (role === 'teacher') window.location.href = 'teacher.html';
  else if (role === 'admin') window.location.href = 'admin.html';
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  try {
    const data = await apiRequest('/auth/login', { method: 'POST', body: { email, password } });
    saveSession(data.token, data.user);
    redirectForRole(data.user.role);
  } catch (err) {
    showMessage(err.message);
  }
  return false;
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const role = document.getElementById('regRole').value;

  try {
    await apiRequest('/auth/register', { method: 'POST', body: { name, email, password, role } });
    showMessage('Account created! You can sign in now.', 'success');
    showTab('login');
    document.getElementById('loginEmail').value = email;
  } catch (err) {
    showMessage(err.message);
  }
  return false;
}

// If already logged in, skip straight to dashboard
(function checkSession() {
  const user = getUser();
  if (user && getToken()) redirectForRole(user.role);
})();
