document.addEventListener('DOMContentLoaded', async () => {
  const session = LT.renderShell('borrowing');
  if (!session) return;
  await LT.loadData();

  const content = document.getElementById('page-content');
  content.appendChild(document.getElementById('borrowing-template').content.cloneNode(true));

  populateEquipmentSelect();
  renderTable();

  document.getElementById('statusFilter').addEventListener('change', renderTable);
  document.getElementById('newRequestBtn').addEventListener('click', () => {
    document.getElementById('borrowForm').reset();
    document.getElementById('borrowModalOverlay').classList.add('open');
  });
  document.getElementById('borrowModalClose').addEventListener('click', closeModal);
  document.getElementById('borrowCancelBtn').addEventListener('click', closeModal);
  document.getElementById('borrowModalOverlay').addEventListener('click', (e) => { if (e.target.id === 'borrowModalOverlay') closeModal(); });

  document.getElementById('borrowForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const eqId = parseInt(document.getElementById('bEquipment').value);
    const eq = LT.data().equipment.find(x => x.id === eqId);
    const d = LT.data();
    d.borrowing.push({
      id: d.nextBid++,
      equipmentId: eqId,
      equipment: eq ? eq.name : 'Unknown',
      laboratory: eq ? eq.laboratory : '—',
      requester: document.getElementById('bRequester').value.trim(),
      role: document.getElementById('bRole').value,
      issueDate: document.getElementById('bIssueDate').value,
      returnDate: document.getElementById('bReturnDate').value,
      status: 'Pending',
    });
    LT.save();
    closeModal();
    LT.toast('Borrow request submitted', 'success');
    renderTable();
    LT.updateBorrowBadge();
  });
});

function closeModal() { document.getElementById('borrowModalOverlay').classList.remove('open'); }

function populateEquipmentSelect() {
  const sel = document.getElementById('bEquipment');
  sel.innerHTML = LT.data().equipment.filter(e => e.status === 'Working').map(e => `<option value="${e.id}">${e.name} — ${e.laboratory}</option>`).join('');
}

function renderTable() {
  const statusF = document.getElementById('statusFilter').value;
  let items = LT.data().borrowing.slice();
  if (statusF) items = items.filter(b => b.status === statusF);
  items.sort((a, b) => b.id - a.id);

  const tbody = document.getElementById('tableBody');
  document.getElementById('emptyState').style.display = items.length ? 'none' : 'block';

  tbody.innerHTML = items.map(b => `
    <tr data-id="${b.id}">
      <td><div class="cell-primary">${b.requester}</div></td>
      <td><span class="chip">${b.role}</span></td>
      <td>${b.equipment}</td>
      <td>${b.laboratory}</td>
      <td>${b.issueDate}</td>
      <td>${b.returnDate}</td>
      <td><span class="badge ${LT.statusBadgeClass(b.status)}">${b.status}</span></td>
      <td><div class="row-actions">
        ${b.status === 'Pending' ? `
          <button class="approve-btn" title="Approve"><i class="fa-solid fa-check"></i></button>
          <button class="danger reject-btn" title="Reject"><i class="fa-solid fa-xmark"></i></button>` : ''}
        ${b.status === 'Approved' ? `<button class="return-btn" title="Mark Returned"><i class="fa-solid fa-rotate-left"></i></button>` : ''}
      </div></td>
    </tr>`).join('');

  tbody.querySelectorAll('tr').forEach(tr => {
    const id = parseInt(tr.dataset.id);
    const approveBtn = tr.querySelector('.approve-btn');
    const rejectBtn = tr.querySelector('.reject-btn');
    const returnBtn = tr.querySelector('.return-btn');
    if (approveBtn) approveBtn.addEventListener('click', () => updateStatus(id, 'Approved'));
    if (rejectBtn) rejectBtn.addEventListener('click', () => updateStatus(id, 'Rejected'));
    if (returnBtn) returnBtn.addEventListener('click', () => updateStatus(id, 'Returned'));
  });
}

function updateStatus(id, status) {
  const d = LT.data();
  const b = d.borrowing.find(x => x.id === id);
  if (b) {
    b.status = status;
    LT.save();
    LT.toast(`Request ${status.toLowerCase()}`, status === 'Rejected' ? 'error' : 'success');
    renderTable();
    LT.updateBorrowBadge();
  }
}
