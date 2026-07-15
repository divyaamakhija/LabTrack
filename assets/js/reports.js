let chart1Ref, chart2Ref;
const REPORT_TYPES = [
  { key: 'dashboard', icon: 'fa-chart-line', title: 'Dashboard Report', desc: 'Full overview snapshot' },
  { key: 'equipment', icon: 'fa-boxes-stacked', title: 'Equipment Report', desc: 'Inventory breakdown' },
  { key: 'maintenance', icon: 'fa-screwdriver-wrench', title: 'Maintenance Report', desc: 'Service ticket summary' },
  { key: 'laboratory', icon: 'fa-flask', title: 'Laboratory Report', desc: 'Per-lab health & value' },
];

document.addEventListener('DOMContentLoaded', async () => {
  const session = LT.renderShell('reports');
  if (!session) return;
  await LT.loadData();

  const content = document.getElementById('page-content');
  content.appendChild(document.getElementById('reports-template').content.cloneNode(true));

  document.getElementById('reportTypeGrid').innerHTML = REPORT_TYPES.map((r, i) => `
    <div class="report-type-card ${i === 0 ? 'active' : ''}" data-key="${r.key}">
      <i class="fa-solid ${r.icon}"></i>
      <div><b>${r.title}</b><span>${r.desc}</span></div>
    </div>`).join('');

  document.getElementById('reportDate').textContent = 'Generated on ' + new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

  document.querySelectorAll('.report-type-card').forEach(c => c.addEventListener('click', () => {
    document.querySelectorAll('.report-type-card').forEach(x => x.classList.remove('active'));
    c.classList.add('active');
    renderReport(c.dataset.key);
  }));

  renderReport('dashboard');

  document.getElementById('printBtn').addEventListener('click', () => window.print());
  document.getElementById('excelBtn').addEventListener('click', exportExcelCSV);
  document.getElementById('pdfBtn').addEventListener('click', () => {
    LT.toast('Preparing PDF via print dialog — choose "Save as PDF"', 'info');
    setTimeout(() => window.print(), 400);
  });
});

function renderReport(key) {
  const titles = { dashboard: 'Dashboard Report', equipment: 'Equipment Report', maintenance: 'Maintenance Report', laboratory: 'Laboratory Report' };
  document.getElementById('reportTitle').textContent = titles[key];

  const s = LT.computeStats();
  const statCards = {
    dashboard: [
      ['Total Equipment', s.totalEquipment, 'fa-boxes-stacked', 'icon-teal'],
      ['Total Asset Value', LT.money(s.totalAssetValue), 'fa-sack-dollar', 'icon-green'],
      ['Working', s.working, 'fa-circle-check', 'icon-blue'],
      ['Needs Attention', s.maintenance + s.faulty, 'fa-triangle-exclamation', 'icon-amber'],
    ],
    equipment: [
      ['Total Items', s.totalEquipment, 'fa-boxes-stacked', 'icon-teal'],
      ['Working', s.working, 'fa-circle-check', 'icon-green'],
      ['Maintenance', s.maintenance, 'fa-screwdriver-wrench', 'icon-amber'],
      ['Scrap', s.scrap, 'fa-trash', 'icon-red'],
    ],
    maintenance: [
      ['Open Tickets', LT.data().maintenance.filter(m => m.status !== 'Completed').length, 'fa-ticket', 'icon-amber'],
      ['Pending', LT.data().maintenance.filter(m => m.status === 'Pending').length, 'fa-hourglass-half', 'icon-blue'],
      ['In Progress', LT.data().maintenance.filter(m => m.status === 'In Progress').length, 'fa-gears', 'icon-purple'],
      ['Completed', LT.data().maintenance.filter(m => m.status === 'Completed').length, 'fa-circle-check', 'icon-green'],
    ],
    laboratory: [
      ['Total Labs', s.totalLabs, 'fa-door-open', 'icon-teal'],
      ['Avg Health', Math.round(LT.LABS.reduce((sum, l) => sum + LT.labStats(l.id).health, 0) / LT.LABS.length) + '%', 'fa-heart-pulse', 'icon-green'],
      ['Total Value', LT.money(s.totalAssetValue), 'fa-sack-dollar', 'icon-blue'],
      ['Total Items', s.totalEquipment, 'fa-boxes-stacked', 'icon-amber'],
    ],
  };

  document.getElementById('reportStats').innerHTML = statCards[key].map(([label, val, icon, cls]) => `
    <div class="stat-card"><div class="stat-icon ${cls}"><i class="fa-solid ${icon}"></i></div><div class="stat-count">${val}</div><div class="stat-label">${label}</div></div>
  `).join('');

  renderCharts();
  renderLabTable();
}

function renderCharts() {
  const labValues = LT.LABS.map(l => LT.labStats(l.id).value);
  const ctx1 = document.getElementById('reportChart1');
  if (chart1Ref) chart1Ref.destroy();
  chart1Ref = new Chart(ctx1, {
    type: 'bar',
    data: { labels: LT.LABS.map(l => l.id.replace('Lab ', '')), datasets: [{ data: labValues, backgroundColor: '#14B8A6', borderRadius: 8, maxBarThickness: 30 }] },
    options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { callback: v => LT.money(v) } } } }
  });

  const eq = LT.data().equipment;
  const statusCounts = { Working: 0, Maintenance: 0, Faulty: 0, Scrap: 0 };
  eq.forEach(e => statusCounts[e.status] = (statusCounts[e.status] || 0) + e.quantity);
  const ctx2 = document.getElementById('reportChart2');
  if (chart2Ref) chart2Ref.destroy();
  chart2Ref = new Chart(ctx2, {
    type: 'doughnut',
    data: { labels: Object.keys(statusCounts), datasets: [{ data: Object.values(statusCounts), backgroundColor: ['#10B981', '#F59E0B', '#EF4444', '#94A3B8'], borderWidth: 0 }] },
    options: { plugins: { legend: { position: 'bottom' } }, cutout: '65%' }
  });
}

function renderLabTable() {
  document.getElementById('reportTableBody').innerHTML = LT.LABS.map(l => {
    const st = LT.labStats(l.id);
    const working = st.items.filter(e => e.status === 'Working').reduce((s, e) => s + e.quantity, 0);
    const maint = st.items.filter(e => e.status === 'Maintenance').reduce((s, e) => s + e.quantity, 0);
    const faulty = st.items.filter(e => e.status === 'Faulty').reduce((s, e) => s + e.quantity, 0);
    return `<tr><td class="cell-primary">${l.id}</td><td>${st.count}</td><td>${LT.moneyFull(st.value)}</td><td>${working}</td><td>${maint}</td><td>${faulty}</td>
      <td><span class="badge ${st.health >= 75 ? 'badge-working' : st.health >= 55 ? 'badge-maintenance' : 'badge-faulty'}">${st.health}%</span></td></tr>`;
  }).join('');
}

function exportExcelCSV() {
  const rows = [['Laboratory', 'Equipment Count', 'Asset Value', 'Health %']];
  LT.LABS.forEach(l => { const st = LT.labStats(l.id); rows.push([l.id, st.count, st.value, st.health]); });
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'labtrack-report.csv';
  a.click();
  LT.toast('Report exported (CSV, opens in Excel)', 'success');
}
