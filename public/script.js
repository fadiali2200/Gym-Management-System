// X FITNESS — Login Script (Fixed & Complete)

// ── Toggle between Login and Register panels ──
function toggleForm() {
  document.getElementById('container').classList.toggle('active');
  document.getElementById('login-err').textContent = '';
  document.getElementById('reg-err').textContent   = '';
}

// ── Login Function ──
async function doLogin() {
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value.trim();
  const errEl    = document.getElementById('login-err');
  const btnText  = document.getElementById('login-btn-text');
  errEl.textContent = '';

  if (!username || !password) {
    errEl.textContent = '✕ Please enter username and password.';
    return;
  }

  btnText.textContent = 'Logging in...';

  try {
    const res  = await fetch('/api/auth/login', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (!res.ok) throw new Error(data.message || 'Login failed.');

    localStorage.setItem('xfit_token', data.token);
    localStorage.setItem('xfit_user',  JSON.stringify(data.user));
    window.location.href = '/dashboard';

  } catch (err) {
    errEl.textContent = '✕ ' + err.message;
    btnText.textContent = 'Login';
  }
}

// ── Register Function ──
async function doRegister() {
  const name     = document.getElementById('reg-name').value.trim();
  const email    = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value.trim();
  const errEl    = document.getElementById('reg-err');
  const btnText  = document.getElementById('reg-btn-text');
  errEl.textContent = '';

  if (!name || !password) {
    errEl.textContent = '✕ Name and password are required.';
    return;
  }

  // Auto-generate username from name (lowercase, no spaces)
  const username = name.toLowerCase().replace(/\s+/g, '');

  btnText.textContent = 'Creating...';

  try {
    const res  = await fetch('/api/auth/register', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ username, password, name, email })
    });
    const data = await res.json();

    if (!res.ok) throw new Error(data.message || 'Registration failed.');

    alert(`✅ Account created!\nUsername: ${username}\nYou can now login.`);
    toggleForm();

    // Pre-fill login username after register
    document.getElementById('login-username').value = username;

  } catch (err) {
    errEl.textContent = '✕ ' + err.message;
    btnText.textContent = 'Register';
  }
}

// ── Enter key support ──
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('login-username').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  document.getElementById('login-password').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  document.getElementById('reg-name').addEventListener('keydown',     e => { if (e.key === 'Enter') doRegister(); });
  document.getElementById('reg-email').addEventListener('keydown',    e => { if (e.key === 'Enter') doRegister(); });
  document.getElementById('reg-password').addEventListener('keydown', e => { if (e.key === 'Enter') doRegister(); });
});
