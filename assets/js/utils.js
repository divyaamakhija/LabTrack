/* ============================================================
   LabTrack Pro — Core utility / data layer (window.LT)
   ============================================================ */
(function () {
  const DATA_KEY = 'labtrack_pro_data_v1';
  const SESSION_KEY = 'labtrack_pro_session_v1';
  const SEED_URL_CANDIDATES = ['../data/inventory.json', 'data/inventory.json'];

  const LABS = [
    { id: 'Lab 201', fullName: 'Basic Electronics & Circuits Lab' },
    { id: 'Lab 202A', fullName: 'Digital Electronics Lab' },
    { id: 'Lab 202B', fullName: 'Microprocessor & Microcontroller Lab' },
    { id: 'Lab 203', fullName: 'Communication Systems Lab' },
    { id: 'Lab 205', fullName: 'Power Electronics Lab' },
    { id: 'Lab 206', fullName: 'VLSI & Embedded Systems Lab' },
    { id: 'Lab 209', fullName: 'Project & Research Lab' },
  ];

  const NAV_ITEMS = [
    { key: 'dashboard', label: 'Dashboard', icon: 'fa-grid-2', href: 'dashboard.html' },
    { key: 'labs', label: 'Laboratories', icon: 'fa-door-open', href: 'labs.html' },
    { key: 'inventory', label: 'Inventory', icon: 'fa-boxes-stacked', href: 'inventory.html' },
    { key: 'maintenance', label: 'Maintenance', icon: 'fa-screwdriver-wrench', href: 'maintenance.html' },
    { key: 'borrowing', label: 'Borrowing', icon: 'fa-right-left', href: 'borrowing.html', badgeId: 'navBorrowBadge' },
    { key: 'reports', label: 'Reports', icon: 'fa-chart-line', href: 'reports.html' },
    { key: 'users', label: 'Users', icon: 'fa-users', href: 'users.html' },
  ];

  let cachedData = null;

  /* ---------------- Session ---------------- */
  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; }
  }
  function setSession(session) { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); }
  function clearSession() { localStorage.removeItem(SESSION_KEY); }

  /* ---------------- Data load / save ---------------- */
  async function loadData() {
    if (cachedData) return cachedData;
    const stored = localStorage.getItem(DATA_KEY);
    if (stored) {
      try { cachedData = JSON.parse(stored); updateBorrowBadge(); return cachedData; } catch { /* fall through to reseed */ }
    }
    let seed = null;
    for (const url of SEED_URL_CANDIDATES) {
      try {
        const res = await fetch(url);
        if (res.ok) { seed = await res.json(); break; }
      } catch { /* try next candidate — fetch() of local files fails under file:// */ }
    }
    // Fallback: when opened directly as a file (no server), fetch() of the JSON
    // seed is blocked by the browser and silently fails, leaving every chart and
    // stat empty. assets/js/seed-data.js carries the same dataset inline so the
    // dashboard always has real data to render.
    if (!seed && window.LT_SEED_DATA) seed = window.LT_SEED_DATA;
    if (!seed) seed = { equipment: [], maintenance: [], borrowing: [], users: [], activity: [] };

    cachedData = {
      equipment: seed.equipment || [],
      maintenance: seed.maintenance || [],
      borrowing: seed.borrowing || [],
      users: seed.users && seed.users.length ? seed.users : defaultUsers(),
      activity: seed.activity && seed.activity.length ? seed.activity : defaultActivity(),
      nextId: (Math.max(0, ...(seed.equipment || []).map(e => e.id)) || 0) + 1,
      nextMid: (Math.max(0, ...(seed.maintenance || []).map(m => m.id)) || 0) + 1,
      nextBid: (Math.max(0, ...(seed.borrowing || []).map(b => b.id)) || 0) + 1,
    };
    save();
    updateBorrowBadge();
    return cachedData;
  }

  function defaultUsers() {
    return [
      { id: 1, name: 'Divyaa Sharma', email: 'divyaa.sharma@vesit.ac.in', role: 'Administrator', dept: 'ECS' },
      { id: 2, name: 'Rohan Mehta', email: 'rohan.mehta@vesit.ac.in', role: 'Lab Assistant', dept: 'ECS' },
      { id: 3, name: 'Prof. Anita Rao', email: 'anita.rao@vesit.ac.in', role: 'Faculty', dept: 'ECS' },
      { id: 4, name: 'Kabir Singh', email: 'kabir.singh@vesit.ac.in', role: 'Student', dept: 'ECS' },
    ];
  }
  function defaultActivity() {
    const now = Date.now();
    return [
      { text: 'Function generator added to Lab 201', time: '2 hours ago' },
      { text: 'Maintenance ticket completed — CRO, Lab 202A', time: '5 hours ago' },
      { text: 'Borrow request approved for Prof. Anita Rao', time: 'Yesterday' },
      { text: 'Multimeter returned to Lab 203', time: '2 days ago' },
      { text: 'New user added: Kabir Singh (Student)', time: '3 days ago' },
    ];
  }

  function data() { return cachedData; }
  function save() { localStorage.setItem(DATA_KEY, JSON.stringify(cachedData)); }

  /* ---------------- Stats ---------------- */
  function computeStats() {
    const eq = cachedData.equipment;
    const totalEquipment = eq.reduce((s, e) => s + (e.quantity || 0), 0);
    const totalAssetValue = eq.reduce((s, e) => s + (e.quantity || 0) * (e.cost || 0), 0);
    const working = eq.filter(e => e.status === 'Working').reduce((s, e) => s + e.quantity, 0);
    const maintenance = eq.filter(e => e.status === 'Maintenance').reduce((s, e) => s + e.quantity, 0);
    const faulty = eq.filter(e => e.status === 'Faulty').reduce((s, e) => s + e.quantity, 0);
    const scrap = eq.filter(e => e.status === 'Scrap').reduce((s, e) => s + e.quantity, 0);
    const borrowRequests = cachedData.borrowing.filter(b => b.status === 'Pending').length;
    return { totalEquipment, totalAssetValue, working, maintenance, faulty, scrap, borrowRequests, totalLabs: LABS.length };
  }

  function labStats(labId) {
    const items = cachedData.equipment.filter(e => e.laboratory === labId);
    const count = items.reduce((s, e) => s + (e.quantity || 0), 0);
    const value = items.reduce((s, e) => s + (e.quantity || 0) * (e.cost || 0), 0);
    const working = items.filter(e => e.status === 'Working').reduce((s, e) => s + e.quantity, 0);
    const health = count > 0 ? Math.round((working / count) * 100) : 100;
    return { items, count, value, health };
  }

  function healthLabel(health) {
    if (health >= 90) return { text: 'Excellent', cls: 'excellent' };
    if (health >= 75) return { text: 'Good', cls: 'good' };
    if (health >= 55) return { text: 'Fair', cls: 'fair' };
    return { text: 'Poor', cls: 'poor' };
  }

  /* ---------------- Formatters ---------------- */
  function money(v) {
    v = Number(v) || 0;
    if (v >= 10000000) return '₹' + (v / 10000000).toFixed(2) + 'Cr';
    if (v >= 100000) return '₹' + (v / 100000).toFixed(2) + 'L';
    if (v >= 1000) return '₹' + (v / 1000).toFixed(1) + 'K';
    return '₹' + Math.round(v);
  }
  function moneyFull(v) {
    v = Number(v) || 0;
    return '₹' + Math.round(v).toLocaleString('en-IN');
  }
  function initials(name) {
    if (!name) return '—';
    return name.trim().split(/\s+/).slice(0, 2).map(p => p[0].toUpperCase()).join('');
  }
  function statusBadgeClass(status) {
    const map = {
      Working: 'badge-working', Maintenance: 'badge-maintenance', Faulty: 'badge-faulty', Scrap: 'badge-scrap',
      High: 'badge-high', Medium: 'badge-medium', Low: 'badge-low',
      Pending: 'badge-pending', Approved: 'badge-approved', Rejected: 'badge-rejected', Returned: 'badge-returned',
    };
    return map[status] || 'chip';
  }

  function animateCount(el, target, isMoney) {
    const duration = 900;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = target * eased;
      el.textContent = isMoney ? money(val) : Math.round(val).toLocaleString('en-IN');
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = isMoney ? money(target) : Math.round(target).toLocaleString('en-IN');
    }
    requestAnimationFrame(tick);
  }

  /* ---------------- Toasts ---------------- */
  function ensureToastStack() {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      document.body.appendChild(stack);
    }
    return stack;
  }
  function toast(message, type = 'info') {
    const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info' };
    const stack = ensureToastStack();
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span>${message}</span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateX(30px)';
      setTimeout(() => el.remove(), 300);
    }, 3200);
  }

  /* ---------------- Borrow badge ---------------- */
  function updateBorrowBadge() {
    const badge = document.getElementById('navBorrowBadge');
    if (!badge || !cachedData) return;
    const pending = cachedData.borrowing.filter(b => b.status === 'Pending').length;
    badge.textContent = pending;
    badge.style.display = pending > 0 ? 'inline-block' : 'none';
  }

  /* ---------------- Shell (sidebar + topbar) ---------------- */
  function renderShell(activePage) {
    const session = getSession();
    if (!session) {
      window.location.href = 'index.html';
      return null;
    }

    const shell = document.getElementById('app-shell');
    const navHtml = NAV_ITEMS.map(n => `
      <a href="${n.href}" class="${n.key === activePage ? 'active' : ''}">
        <i class="fa-solid ${n.icon}"></i><span>${n.label}</span>
        ${n.badgeId ? `<span class="badge-pill" id="${n.badgeId}" style="display:none">0</span>` : ''}
      </a>`).join('');

    shell.innerHTML = `
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-brand">
          <div class="brand-mark">LT</div>
          <div class="brand-text"><b>LabTrack Pro</b><span>VESIT · ECS Dept</span></div>
        </div>
        <nav class="sidebar-nav">${navHtml}</nav>
        <div class="sidebar-foot">
          <button class="sidebar-collapse-btn" id="sidebarCollapseBtn"><i class="fa-solid fa-angles-left"></i> Collapse</button>
        </div>
      </aside>
      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button class="topbar-menu-btn" id="topbarMenuBtn"><i class="fa-solid fa-bars"></i></button>
            <div class="topbar-search">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" id="globalSearch" placeholder="Search equipment, labs..." />
            </div>
          </div>
          <div class="topbar-right">
            <button class="topbar-icon-btn" title="Notifications"><i class="fa-solid fa-bell"></i><span class="dot"></span></button>
            <div class="user-menu" id="userMenu">
              <div class="user-avatar">${initials(session.name)}</div>
              <div class="user-info"><b>${session.name}</b><span>${session.role}</span></div>
              <div class="user-dropdown" id="userDropdown">
                <a href="users.html"><i class="fa-solid fa-user"></i> My Account</a>
                <button class="logout" id="logoutBtn"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>
              </div>
            </div>
          </div>
        </header>
        <main class="page-content" id="page-content"></main>
      </div>
    `;

    // Collapse sidebar
    const sidebar = document.getElementById('sidebar');
    document.getElementById('sidebarCollapseBtn').addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
    });
    document.getElementById('topbarMenuBtn').addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
    });

    // User dropdown
    const userMenu = document.getElementById('userMenu');
    const userDropdown = document.getElementById('userDropdown');
    userMenu.addEventListener('click', (e) => { e.stopPropagation(); userDropdown.classList.toggle('open'); });
    document.addEventListener('click', () => userDropdown.classList.remove('open'));

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', () => {
      clearSession();
      window.location.href = 'index.html';
    });

    // Global search -> inventory page
    document.getElementById('globalSearch').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.value.trim()) {
        window.location.href = `inventory.html?q=${encodeURIComponent(e.target.value.trim())}`;
      }
    });

    return session;
  }

  /* ---------------- Expose ---------------- */
  window.LT = {
    LABS, NAV_ITEMS,
    getSession, setSession, clearSession,
    loadData, data, save,
    computeStats, labStats, healthLabel,
    money, moneyFull, initials, statusBadgeClass, animateCount,
    toast, updateBorrowBadge,
    renderShell,
  };
})();
