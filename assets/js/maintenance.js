document.addEventListener('DOMContentLoaded', async () => {
  const session = LT.renderShell('maintenance');
  if (!session) return;
  await LT.loadData();

  const content = document.getElementById('page-content');
  content.appendChild(document.getElementById('maintenance-template').content.cloneNode(true));

  populateEquipmentSelect();
  renderBoard();
  bindDnD();

  document.getElementById('addTicketBtn').addEventListener('click', () => {
    document.getElementById('ticketForm').reset();
    document.getElementById('ticketModalOverlay').classList.add('open');
  });
  document.getElementById('ticketModalClose').addEventListener('click', closeTicketModal);
  document.getElementById('ticketCancelBtn').addEventListener('click', closeTicketModal);
  document.getElementById('ticketModalOverlay').addEventListener('click', (e) => { if (e.target.id === 'ticketModalOverlay') closeTicketModal(); });

  document.getElementById('ticketForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const eqId = parseInt(document.getElementById('tEquipment').value);
    const eq = LT.data().equipment.find(x => x.id === eqId);
    const d = LT.data();
    d.maintenance.push({
      id: d.nextMid++,
      equipmentId: eqId,
      equipment: eq ? eq.name : 'Unknown',
      laboratory: eq ? eq.laboratory : '—',
      engineer: document.getElementById('tEngineer').value.trim(),
      priority: document.getElementById('tPriority').value,
      issue: document.getElementById('tIssue').value.trim(),
      date: document.getElementById('tDate').value || new Date().toISOString().slice(0, 10),
      status: 'Pending',
    });
    LT.save();
    closeTicketModal();
    LT.toast('Maintenance ticket created', 'success');
    renderBoard();
  });
});

function closeTicketModal() { document.getElementById('ticketModalOverlay').classList.remove('open'); }

function populateEquipmentSelect() {
  const sel = document.getElementById('tEquipment');
  sel.innerHTML = LT.data().equipment.map(e => `<option value="${e.id}">${e.name} — ${e.laboratory}</option>`).join('');
}

function renderBoard() {
  const groups = { 'Pending': [], 'In Progress': [], 'Completed': [] };
  LT.data().maintenance.forEach(m => { if (groups[m.status]) groups[m.status].push(m); });

  document.getElementById('countPending').textContent = groups['Pending'].length;
  document.getElementById('countProgress').textContent = groups['In Progress'].length;
  document.getElementById('countCompleted').textContent = groups['Completed'].length;

  document.getElementById('listPending').innerHTML = cardHtml(groups['Pending']);
  document.getElementById('listProgress').innerHTML = cardHtml(groups['In Progress']);
  document.getElementById('listCompleted').innerHTML = cardHtml(groups['Completed']);

  document.querySelectorAll('.kanban-card').forEach(card => {
    card.addEventListener('dragstart', () => card.classList.add('dragging'));
    card.addEventListener('dragend', () => card.classList.remove('dragging'));
  });
}

function cardHtml(list) {
  if (!list.length) return '<p class="cell-sub" style="padding:10px">No tickets here.</p>';
  return list.map(m => `
    <div class="kanban-card" draggable="true" data-id="${m.id}" style="border-left-color:${m.priority === 'High' ? 'var(--danger)' : m.priority === 'Medium' ? 'var(--warning)' : 'var(--primary)'}">
      <div class="kc-top">
        <div><div class="kc-eq">${m.equipment}</div><div class="kc-lab">${m.laboratory}</div></div>
        <span class="badge ${LT.statusBadgeClass(m.priority)}">${m.priority}</span>
      </div>
      <div class="kc-issue">${m.issue}</div>
      <div class="kc-foot">
        <div class="kc-engineer"><div class="kc-avatar">${LT.initials(m.engineer)}</div>${m.engineer}</div>
        <span>${m.date}</span>
      </div>
    </div>`).join('');
}

function bindDnD() {
  document.querySelectorAll('.kanban-list').forEach(list => {
    list.addEventListener('dragover', (e) => {
      e.preventDefault();
      list.closest('.kanban-col').classList.add('drag-over');
    });
    list.addEventListener('dragleave', () => list.closest('.kanban-col').classList.remove('drag-over'));
    list.addEventListener('drop', (e) => {
      e.preventDefault();
      const col = list.closest('.kanban-col');
      col.classList.remove('drag-over');
      const dragging = document.querySelector('.kanban-card.dragging');
      if (!dragging) return;
      const id = parseInt(dragging.dataset.id);
      const newStatus = col.dataset.status;
      const d = LT.data();
      const ticket = d.maintenance.find(m => m.id === id);
      if (ticket && ticket.status !== newStatus) {
        ticket.status = newStatus;
        LT.save();
        LT.toast(`Ticket moved to ${newStatus}`, 'info');
        renderBoard();
        bindDnD();
      }
    });
  });
}
