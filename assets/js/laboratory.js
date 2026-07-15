let sortKey = 'name', sortDir = 1;
let currentLab = null;

document.addEventListener('DOMContentLoaded', async () => {
  const session = LT.renderShell('labs');
  if (!session) return;
  await LT.loadData();

  const params = new URLSearchParams(window.location.search);
  currentLab = params.get('lab') || LT.LABS[0].id;
  if (!LT.LABS.find(l => l.id === currentLab)) currentLab = LT.LABS[0].id;

  const content = document.getElementById('page-content');
  content.appendChild(document.getElementById('laboratory-template').content.cloneNode(true));

  const labMeta = LT.LABS.find(l => l.id === currentLab);
  document.getElementById('labTitle').textContent = currentLab;
  document.getElementById('labSubtitle').textContent = labMeta.fullName;

  renderStatsAndHealth();
  renderTable();

  document.getElementById('searchInput').addEventListener('input', renderTable);
  document.getElementById('statusFilter').addEventListener('change', renderTable);
  document.querySelectorAll('th[data-sort]').forEach(th => th.addEventListener('click', () => {
    const k = th.dataset.sort;
    if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = 1; }
    renderTable();
  }));

  document.getElementById('addEqBtn').addEventListener('click', () => {
    EquipmentUI.openAddModal((id, payload) => {
      const d = LT.data();
      payload.id = d.nextId++;
      payload.laboratory = payload.laboratory || currentLab;
      payload.maintenanceHistory = []; payload.borrowHistory = [];
      d.equipment.push(payload);
      LT.save();
      LT.toast('Equipment added successfully', 'success');
      renderStatsAndHealth(); renderTable();
    });
  });
});

function renderStatsAndHealth() {
  const st = LT.labStats(currentLab);
  const hl = LT.healthLabel(st.health);
  document.getElementById('labHealthRing').textContent = st.health + '%';

  const working = st.items.filter(e => e.status === 'Working').reduce((s, e) => s + e.quantity, 0);
  const maint = st.items.filter(e => e.status === 'Maintenance').reduce((s, e) => s + e.quantity, 0);
  const faulty = st.items.filter(e => e.status === 'Faulty').reduce((s, e) => s + e.quantity, 0);

  document.getElementById('labStatGrid').innerHTML = `
    <div class="stat-card"><div class="stat-icon icon-teal"><i class="fa-solid fa-boxes-stacked"></i></div><div class="stat-count">${st.count}</div><div class="stat-label">Equipment Count</div></div>
    <div class="stat-card"><div class="stat-icon icon-green"><i class="fa-solid fa-sack-dollar"></i></div><div class="stat-count">${LT.money(st.value)}</div><div class="stat-label">Asset Value</div></div>
    <div class="stat-card"><div class="stat-icon icon-blue"><i class="fa-solid fa-circle-check"></i></div><div class="stat-count">${working}</div><div class="stat-label">Working</div></div>
    <div class="stat-card"><div class="stat-icon icon-amber"><i class="fa-solid fa-screwdriver-wrench"></i></div><div class="stat-count">${maint + faulty}</div><div class="stat-label">Needs Attention</div></div>
  `;
}

function getFiltered() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const statusF = document.getElementById('statusFilter').value;
  let items = LT.data().equipment.filter(e => e.laboratory === currentLab);
  if (q) items = items.filter(e => (e.name + ' ' + e.grr + ' ' + e.description).toLowerCase().includes(q));
  if (statusF) items = items.filter(e => e.status === statusF);
  items.sort((a, b) => {
    let va = a[sortKey], vb = b[sortKey];
    if (typeof va === 'string') { va = va.toLowerCase(); vb = (vb || '').toLowerCase(); }
    if (va < vb) return -1 * sortDir;
    if (va > vb) return 1 * sortDir;
    return 0;
  });
  return items;
}

function renderTable() {
  const items = getFiltered();
  const tbody = document.getElementById('tableBody');
  document.getElementById('emptyState').style.display = items.length ? 'none' : 'block';

  tbody.innerHTML = items.map(e => `
    <tr data-id="${e.id}">
      <td>${e.grr || '—'}</td>
      <td><div class="cell-primary">${e.name}</div><div class="cell-sub">${(e.description || '').slice(0, 45)}</div></td>
      <td>${e.quantity}</td>
      <td>${LT.moneyFull(e.cost)}</td>
      <td>${e.purchaseYear || '—'}</td>
      <td><span class="badge ${LT.statusBadgeClass(e.status)}">${e.status}</span></td>
      <td><div class="row-actions">
        <button class="view-btn" title="View"><i class="fa-solid fa-eye"></i></button>
        <button class="edit-btn" title="Edit"><i class="fa-solid fa-pen"></i></button>
        <button class="danger delete-btn" title="Delete"><i class="fa-solid fa-trash"></i></button>
      </div></td>
    </tr>`).join('');

  tbody.querySelectorAll('tr').forEach(tr => {
    const id = parseInt(tr.dataset.id);
    const item = LT.data().equipment.find(e => e.id === id);
    tr.querySelector('.view-btn').addEventListener('click', () => EquipmentUI.openDrawer(item, openEdit, doDelete));
    tr.querySelector('.edit-btn').addEventListener('click', () => openEdit(item));
    tr.querySelector('.delete-btn').addEventListener('click', () => doDelete(item));
  });
}

function openEdit(item) {
  EquipmentUI.openEditModal(item, (id, payload) => {
    const d = LT.data();
    const idx = d.equipment.findIndex(e => e.id === id);
    if (idx > -1) d.equipment[idx] = { ...d.equipment[idx], ...payload };
    LT.save();
    LT.toast('Equipment updated', 'success');
    renderStatsAndHealth(); renderTable();
  });
}
function doDelete(item) {
  if (!confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
  const d = LT.data();
  d.equipment = d.equipment.filter(e => e.id !== item.id);
  LT.save();
  EquipmentUI.closeDrawer();
  LT.toast('Equipment deleted', 'success');
  renderStatsAndHealth(); renderTable();
}
