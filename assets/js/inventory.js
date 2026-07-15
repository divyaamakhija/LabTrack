let sortKey = 'name', sortDir = 1;
let currentPage = 1;
const PAGE_SIZE = 12;

document.addEventListener('DOMContentLoaded', async () => {
  const session = LT.renderShell('inventory');
  if (!session) return;
  await LT.loadData();

  const content = document.getElementById('page-content');
  content.appendChild(document.getElementById('inventory-template').content.cloneNode(true));

  const labFilter = document.getElementById('labFilter');
  LT.LABS.forEach(l => {
    const opt = document.createElement('option');
    opt.value = l.id; opt.textContent = l.id;
    labFilter.appendChild(opt);
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get('q')) document.getElementById('searchInput').value = params.get('q');
  if (params.get('lab')) labFilter.value = params.get('lab');

  renderTable();

  document.getElementById('searchInput').addEventListener('input', () => { currentPage = 1; renderTable(); });
  labFilter.addEventListener('change', () => { currentPage = 1; renderTable(); });
  document.getElementById('statusFilter').addEventListener('change', () => { currentPage = 1; renderTable(); });
  document.querySelectorAll('th[data-sort]').forEach(th => th.addEventListener('click', () => {
    const k = th.dataset.sort;
    if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = 1; }
    renderTable();
  }));

  document.getElementById('addEqBtn').addEventListener('click', () => {
    EquipmentUI.openAddModal((id, payload) => {
      const d = LT.data();
      payload.id = d.nextId++;
      payload.maintenanceHistory = []; payload.borrowHistory = [];
      d.equipment.push(payload);
      LT.save();
      LT.toast('Equipment added successfully', 'success');
      renderTable();
    });
  });

  document.getElementById('exportBtn').addEventListener('click', exportCSV);
});

function getFiltered() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const lab = document.getElementById('labFilter').value;
  const statusF = document.getElementById('statusFilter').value;
  let items = LT.data().equipment.slice();
  if (q) items = items.filter(e => (e.name + ' ' + e.grr + ' ' + e.description).toLowerCase().includes(q));
  if (lab) items = items.filter(e => e.laboratory === lab);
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
  document.getElementById('resultCount').textContent = `${items.length} equipment item${items.length !== 1 ? 's' : ''} found`;

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const pageItems = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const tbody = document.getElementById('tableBody');
  document.getElementById('emptyState').style.display = items.length ? 'none' : 'block';

  tbody.innerHTML = pageItems.map(e => `
    <tr data-id="${e.id}">
      <td>${e.grr || '—'}</td>
      <td><div class="cell-primary">${e.name}</div><div class="cell-sub">${(e.description || '').slice(0, 45)}</div></td>
      <td>${e.quantity}</td>
      <td>${LT.moneyFull(e.cost)}</td>
      <td>${e.purchaseYear || '—'}</td>
      <td>${e.supplier || '—'}</td>
      <td><span class="chip">${e.laboratory}</span></td>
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

  document.getElementById('pagination').innerHTML = `
    <span>Page ${currentPage} of ${totalPages}</span>
    <div style="display:flex;gap:8px">
      <button class="btn btn-outline btn-sm" id="prevPage" ${currentPage === 1 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left"></i></button>
      <button class="btn btn-outline btn-sm" id="nextPage" ${currentPage === totalPages ? 'disabled' : ''}><i class="fa-solid fa-chevron-right"></i></button>
    </div>`;
  const prev = document.getElementById('prevPage'), next = document.getElementById('nextPage');
  if (prev) prev.addEventListener('click', () => { currentPage--; renderTable(); });
  if (next) next.addEventListener('click', () => { currentPage++; renderTable(); });
}

function openEdit(item) {
  EquipmentUI.openEditModal(item, (id, payload) => {
    const d = LT.data();
    const idx = d.equipment.findIndex(e => e.id === id);
    if (idx > -1) d.equipment[idx] = { ...d.equipment[idx], ...payload };
    LT.save();
    LT.toast('Equipment updated', 'success');
    renderTable();
  });
}
function doDelete(item) {
  if (!confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
  const d = LT.data();
  d.equipment = d.equipment.filter(e => e.id !== item.id);
  LT.save();
  EquipmentUI.closeDrawer();
  LT.toast('Equipment deleted', 'success');
  renderTable();
}

function exportCSV() {
  const items = getFiltered();
  const headers = ['GRR', 'Name', 'Description', 'Quantity', 'Cost', 'PurchaseYear', 'Supplier', 'Laboratory', 'Status', 'PO Number'];
  const rows = items.map(e => [e.grr, e.name, e.description, e.quantity, e.cost, e.purchaseYear, e.supplier, e.laboratory, e.status, e.poNumber]
    .map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(','));
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'labtrack-inventory.csv';
  a.click();
  LT.toast('Inventory exported to CSV', 'success');
}
