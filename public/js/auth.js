/* ============================================
   DEPLOYBUDDIES — AUTH MODULE
   Handles login, signup, logout, auth state
   ============================================ */

const AUTH_API = '/api/auth';

// ──────────────────────────────────────────
// Token Management
// ──────────────────────────────────────────
function setToken(token) {
  localStorage.setItem('db_token', token);
}

function getToken() {
  return localStorage.getItem('db_token');
}

function removeToken() {
  localStorage.removeItem('db_token');
  localStorage.removeItem('db_user');
}

function setUser(user) {
  localStorage.setItem('db_user', JSON.stringify(user));
}

function getUser() {
  const u = localStorage.getItem('db_user');
  return u ? JSON.parse(u) : null;
}

function isLoggedIn() {
  return !!getToken();
}

function logout() {
  removeToken();
  window.location.href = 'index.html';
}

// ──────────────────────────────────────────
// API Helpers
// ──────────────────────────────────────────
async function authFetch(url, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  return res;
}

// ──────────────────────────────────────────
// Login
// ──────────────────────────────────────────
async function loginUser(email, password) {
  const res = await fetch(`${AUTH_API}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || 'Login failed');
  }

  setToken(data.token);
  setUser({ _id: data._id, name: data.name, email: data.email, role: data.role });
  return data;
}

// ──────────────────────────────────────────
// Register
// ──────────────────────────────────────────
async function registerUser(name, email, password) {
  const res = await fetch(`${AUTH_API}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password })
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || 'Registration failed');
  }

  setToken(data.token);
  setUser({ _id: data._id, name: data.name, email: data.email, role: data.role });
  return data;
}

// ──────────────────────────────────────────
// Get Current User from API
// ──────────────────────────────────────────
async function fetchCurrentUser() {
  const res = await authFetch(`${AUTH_API}/me`);

  if (!res.ok) {
    removeToken();
    return null;
  }

  const data = await res.json();
  setUser(data);
  return data;
}

// ──────────────────────────────────────────
// Navbar Auth State (called from script.js)
// ──────────────────────────────────────────
function updateNavbarAuth() {
  const navLinks = document.getElementById('navLinks');
  if (!navLinks) return;

  // Remove existing auth items
  const existing = navLinks.querySelector('.nav-auth');
  if (existing) existing.remove();

  const li = document.createElement('li');
  li.className = 'nav-auth';

  if (isLoggedIn()) {
    const user = getUser();
    const initial = user ? user.name.charAt(0).toUpperCase() : '?';
    li.innerHTML = `
      <div class="nav-user" id="navUser">
        <div class="nav-user__avatar">${initial}</div>
        <span class="nav-user__name">${user ? user.name.split(' ')[0] : 'User'}</span>
        <i class="fa-solid fa-chevron-down nav-user__arrow"></i>
        <div class="nav-user__dropdown" id="navUserDropdown">
          <a href="my-orders.html"><i class="fa-solid fa-box-open"></i> My Orders</a>
          ${user && user.role === 'admin' ? '<a href="admin.html"><i class="fa-solid fa-gauge-high"></i> Admin Panel</a>' : ''}
          <div class="nav-user__dropdown-divider"></div>
          <a href="#" id="logoutBtn"><i class="fa-solid fa-right-from-bracket"></i> Logout</a>
        </div>
      </div>
    `;
    navLinks.appendChild(li);

    // Toggle dropdown
    const navUser = li.querySelector('#navUser');
    const dropdown = li.querySelector('#navUserDropdown');
    navUser.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('show');
    });

    // Close dropdown on outside click
    document.addEventListener('click', () => {
      dropdown.classList.remove('show');
    });

    // Logout button
    const logoutBtn = li.querySelector('#logoutBtn');
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      logout();
    });
  } else {
    li.innerHTML = `
      <a href="login.html" class="btn btn-outline nav-login-btn" style="padding: 10px 22px; font-size: 0.85rem;">
        <i class="fa-solid fa-right-to-bracket"></i> Login
      </a>
    `;
    navLinks.appendChild(li);
  }
}

// ──────────────────────────────────────────
// Login Form Handler
// ──────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    // Redirect if already logged in
    if (isLoggedIn()) {
      window.location.href = 'index.html';
      return;
    }

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrors();

      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;
      let valid = true;

      if (!email) { showFieldError('loginEmailError', 'Email is required'); valid = false; }
      else if (!/^\S+@\S+\.\S+$/.test(email)) { showFieldError('loginEmailError', 'Enter a valid email'); valid = false; }
      if (!password) { showFieldError('loginPasswordError', 'Password is required'); valid = false; }

      if (!valid) return;

      const btn = document.getElementById('loginSubmitBtn');
      setLoading(btn, true);

      try {
        await loginUser(email, password);
        window.location.href = 'index.html';
      } catch (err) {
        showGlobalError('loginGlobalError', err.message);
      } finally {
        setLoading(btn, false);
      }
    });
  }

  // ──────────────────────────────────────────
  // Signup Form Handler
  // ──────────────────────────────────────────
  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    // Redirect if already logged in
    if (isLoggedIn()) {
      window.location.href = 'index.html';
      return;
    }

    // Password strength meter
    const passwordInput = document.getElementById('signupPassword');
    if (passwordInput) {
      passwordInput.addEventListener('input', () => {
        updatePasswordStrength(passwordInput.value);
      });
    }

    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrors();

      const name = document.getElementById('signupName').value.trim();
      const email = document.getElementById('signupEmail').value.trim();
      const password = document.getElementById('signupPassword').value;
      const confirmPassword = document.getElementById('signupConfirmPassword').value;
      const agreeTerms = document.getElementById('agreeTerms').checked;
      let valid = true;

      if (!name) { showFieldError('signupNameError', 'Name is required'); valid = false; }
      if (!email) { showFieldError('signupEmailError', 'Email is required'); valid = false; }
      else if (!/^\S+@\S+\.\S+$/.test(email)) { showFieldError('signupEmailError', 'Enter a valid email'); valid = false; }
      if (!password) { showFieldError('signupPasswordError', 'Password is required'); valid = false; }
      else if (password.length < 6) { showFieldError('signupPasswordError', 'Password must be at least 6 characters'); valid = false; }
      if (password !== confirmPassword) { showFieldError('signupConfirmPasswordError', 'Passwords do not match'); valid = false; }
      if (!agreeTerms) { showGlobalError('signupGlobalError', 'Please agree to the Terms & Conditions'); valid = false; }

      if (!valid) return;

      const btn = document.getElementById('signupSubmitBtn');
      setLoading(btn, true);

      try {
        await registerUser(name, email, password);
        window.location.href = 'index.html';
      } catch (err) {
        showGlobalError('signupGlobalError', err.message);
      } finally {
        setLoading(btn, false);
      }
    });
  }

  // ──────────────────────────────────────────
  // Toggle Password Visibility
  // ──────────────────────────────────────────
  document.querySelectorAll('.auth-toggle-password').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.parentElement.querySelector('input');
      const icon = btn.querySelector('i');
      if (input.type === 'password') {
        input.type = 'text';
        icon.classList.replace('fa-eye', 'fa-eye-slash');
      } else {
        input.type = 'password';
        icon.classList.replace('fa-eye-slash', 'fa-eye');
      }
    });
  });
});

// ──────────────────────────────────────────
// Password Strength Meter
// ──────────────────────────────────────────
function updatePasswordStrength(password) {
  const fill = document.getElementById('passwordStrengthFill');
  const text = document.getElementById('passwordStrengthText');
  if (!fill || !text) return;

  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const levels = [
    { width: '0%', color: 'transparent', label: '' },
    { width: '20%', color: '#ef4444', label: 'Very Weak' },
    { width: '40%', color: '#f59e0b', label: 'Weak' },
    { width: '60%', color: '#eab308', label: 'Fair' },
    { width: '80%', color: '#22c55e', label: 'Strong' },
    { width: '100%', color: '#10b981', label: 'Very Strong' }
  ];

  const level = levels[score] || levels[0];
  fill.style.width = level.width;
  fill.style.background = level.color;
  text.textContent = password.length > 0 ? level.label : '';
  text.style.color = level.color;
}

// ──────────────────────────────────────────
// Error Helpers
// ──────────────────────────────────────────
function showFieldError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.style.display = 'block'; }
}

function showGlobalError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${msg}`; el.style.display = 'block'; }
}

function clearErrors() {
  document.querySelectorAll('.auth-error').forEach(el => {
    el.textContent = '';
    el.style.display = 'none';
  });
}

function setLoading(btn, loading) {
  if (!btn) return;
  if (loading) {
    btn.disabled = true;
    btn.dataset.original = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> <span>Please wait...</span>';
  } else {
    btn.disabled = false;
    btn.innerHTML = btn.dataset.original || btn.innerHTML;
  }
}
