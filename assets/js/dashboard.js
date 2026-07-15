let statusChartRef, labValueChartRef, distributionChartRef;

document.addEventListener('DOMContentLoaded', async () => {
  const session = LT.renderShell('dashboard');
  if (!session) return;
  await LT.loadData();

  const content = document.getElementById('page-content');
  const tpl = document.getElementById('dashboard-template');
  content.appendChild(tpl.content.cloneNode(true));

  setGreeting(session);
  renderStats();
  renderCharts();
  renderLabHealth();
  renderActivity();
  bindQuickActions();
});

function setGreeting(session) {
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good Morning' : hr < 17 ? 'Good Afternoon' : 'Good Evening';
  document.getElementById('heroGreeting').textContent = greet;
  document.getElementById('heroName').textContent = `${greet}, ${session.name.split(' ')[0]} 👋`;
}

function renderStats() {
  const s = LT.computeStats();
  const cards = [
    { label: 'Total Equipment', value: s.totalEquipment, icon: 'fa-boxes-stacked', cls: 'icon-teal', trend: '+4.2%', up: true, isMoney: false },
    { label: 'Total Asset Value', value: s.totalAssetValue, icon: 'fa-sack-dollar', cls: 'icon-green', trend: '+2.1%', up: true, isMoney: true },
    { label: 'Working Equipment', value: s.working, icon: 'fa-circle-check', cls: 'icon-blue', trend: `${Math.round(s.working / s.totalEquipment * 100)}%`, up: true, isMoney: false },
    { label: 'Maintenance Pending', value: s.maintenance + s.faulty, icon: 'fa-screwdriver-wrench', cls: 'icon-amber', trend: '-1.4%', up: false, isMoney: false },
    { label: 'Borrow Requests', value: s.borrowRequests, icon: 'fa-right-left', cls: 'icon-purple', trend: 'Live', up: true, isMoney: false },
    { label: 'Total Laboratories', value: s.totalLabs, icon: 'fa-door-open', cls: 'icon-red', trend: 'Active', up: true, isMoney: false },
  ];
  const grid = document.getElementById('statGrid');
  grid.innerHTML = cards.map(c => `
    <div class="stat-card hover-lift">
      <span class="stat-trend ${c.up ? 'up' : 'down'}"><i class="fa-solid fa-arrow-${c.up ? 'up' : 'down'}"></i>${c.trend}</span>
      <div class="stat-icon ${c.cls}"><i class="fa-solid ${c.icon}"></i></div>
      <div class="stat-count" data-target="${c.value}" data-money="${c.isMoney}">0</div>
      <div class="stat-label">${c.label}</div>
    </div>
  `).join('');
  grid.querySelectorAll('.stat-count').forEach(el => {
    LT.animateCount(el, parseFloat(el.dataset.target), el.dataset.money === 'true');
  });
}

function renderCharts() {
  const eq = LT.data().equipment;
  const palette = ['#14B8A6', '#0EA5E9', '#F59E0B', '#EF4444', '#94A3B8', '#9333EA'];

  // Equipment Status chart (doughnut)
  const statusCounts = { Working: 0, Maintenance: 0, Faulty: 0, Scrap: 0 };
  eq.forEach(e => statusCounts[e.status] = (statusCounts[e.status] || 0) + e.quantity);
  const ctx1 = document.getElementById('statusChart');
  if (statusChartRef) statusChartRef.destroy();
  statusChartRef = new Chart(ctx1, {
    type: 'doughnut',
    data: {
      labels: Object.keys(statusCounts),
      datasets: [{ data: Object.values(statusCounts), backgroundColor: ['#10B981', '#F59E0B', '#EF4444', '#94A3B8'], borderWidth: 0, hoverOffset: 8 }]
    },
    options: { plugins: { legend: { position: 'bottom', labels: { font: { family: 'Poppins', size: 11 }, padding: 14, usePointStyle: true } } }, animation: { animateScale: true, duration: 900 }, cutout: '68%' }
  });

  // Laboratory Asset Value chart (bar)
  const labValues = LT.LABS.map(l => LT.labStats(l.id).value);
  const ctx2 = document.getElementById('labValueChart');
  if (labValueChartRef) labValueChartRef.destroy();
  labValueChartRef = new Chart(ctx2, {
    type: 'bar',
    data: {
      labels: LT.LABS.map(l => l.id.replace('Lab ', '')),
      datasets: [{ data: labValues, backgroundColor: '#14B8A6', borderRadius: 8, maxBarThickness: 34 }]
    },
    options: {
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => LT.moneyFull(c.raw) } } },
      scales: { y: { ticks: { callback: (v) => LT.money(v), font: { family: 'Poppins', size: 10.5 } }, grid: { color: '#F1F5F9' } }, x: { grid: { display: false }, ticks: { font: { family: 'Poppins', size: 10.5 } } } },
      animation: { duration: 900 }
    }
  });

  // Equipment Distribution across labs (polar/pie)
  const distCounts = LT.LABS.map(l => eq.filter(e => e.laboratory === l.id).reduce((s, e) => s + e.quantity, 0));
  const ctx3 = document.getElementById('distributionChart');
  if (distributionChartRef) distributionChartRef.destroy();
  distributionChartRef = new Chart(ctx3, {
    type: 'polarArea',
    data: { labels: LT.LABS.map(l => l.id), datasets: [{ data: distCounts, backgroundColor: palette.map(c => c + 'CC') }] },
    options: { plugins: { legend: { position: 'bottom', labels: { font: { family: 'Poppins', size: 10.5 }, padding: 10, usePointStyle: true } } }, animation: { duration: 900 }, scales: { r: { ticks: { display: false }, grid: { color: '#F1F5F9' } } } }
  });
}

function renderLabHealth() {
  const list = document.getElementById('labHealthList');
  list.innerHTML = LT.LABS.map(l => {
    const st = LT.labStats(l.id);
    const hl = LT.healthLabel(st.health);
    return `
    <div class="lab-health-row">
      <div class="lab-health-icon ${hl.cls}"><i class="fa-solid fa-flask"></i></div>
      <div class="lab-health-info">
        <div class="top-row"><b>${l.id}</b><span class="pct" style="color:var(--${st.health >= 90 ? 'success' : st.health >= 75 ? 'primary-dark' : st.health >= 55 ? 'warning' : 'danger'})">${st.health}%</span></div>
        <div class="progress-bar"><span style="width:${st.health}%"></span></div>
        <div class="label">${hl.text} · ${st.count} items</div>
      </div>
    </div>`;
  }).join('');
}

function renderActivity() {
  const el = document.getElementById('activityTimeline');
  el.innerHTML = LT.data().activity.map(a => `
    <div class="timeline-item">
      <div class="timeline-dot" style="background:var(--primary)"></div>
      <div class="timeline-content"><b>${a.text}</b><span>${a.time}</span></div>
    </div>
  `).join('');
}

function bindQuickActions() {
  document.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if (action === 'add-equipment') {
        EquipmentUI.openAddModal((id, payload) => {
          const d = LT.data();
          payload.id = d.nextId++;
          payload.maintenanceHistory = []; payload.borrowHistory = [];
          d.equipment.push(payload);
          LT.save();
          LT.toast('Equipment added successfully', 'success');
          renderStats(); renderCharts(); renderLabHealth();
        });
      } else if (action === 'labs') window.location.href = 'labs.html';
      else if (action === 'maintenance') window.location.href = 'maintenance.html';
      else if (action === 'borrow') window.location.href = 'borrowing.html';
      else if (action === 'report') window.location.href = 'reports.html';
    });
  });
}
