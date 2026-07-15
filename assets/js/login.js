document.addEventListener('DOMContentLoaded', () => {
  // Already logged in? go straight to dashboard.
  if (LT.getSession()) {
    window.location.href = 'dashboard.html';
    return;
  }

  // Count up the instrumentation-panel stats once their entrance animation starts
  document.querySelectorAll('.vstat-num').forEach(el => {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const duration = 1200;
    const start = performance.now() + 550; // sync with .reveal delay
    function tick(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (now < start + duration) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });

  let selectedRole = 'Administrator';
  const roleOptions = document.querySelectorAll('.role-option');
  roleOptions.forEach(opt => {
    opt.addEventListener('click', () => {
      roleOptions.forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      selectedRole = opt.dataset.role;
    });
  });

  const togglePw = document.getElementById('togglePw');
  const pwInput = document.getElementById('password');
  togglePw.addEventListener('click', () => {
    const isPw = pwInput.type === 'password';
    pwInput.type = isPw ? 'text' : 'password';
    togglePw.innerHTML = `<i class="fa-solid ${isPw ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
  });

  const form = document.getElementById('loginForm');
  const errorBox = document.getElementById('loginError');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !email.includes('@')) {
      showError('Please enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      showError('Password must be at least 4 characters.');
      return;
    }

    const name = email.split('@')[0].split(/[._]/).map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ') || 'User';

    const submitBtn = document.getElementById('loginBtn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch spin"></i> Signing in...';

    setTimeout(() => {
      LT.setSession({ name, email, role: selectedRole, loggedInAt: Date.now() });
      window.location.href = 'dashboard.html';
    }, 500);
  });

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.add('show');
  }
});
