document.addEventListener('DOMContentLoaded', async () => {
  const session = LT.renderShell('users');
  if (!session) return;
  if (session.role !== 'Administrator') {
    document.getElementById('page-content').innerHTML = `
      <div class="empty-state"><i class="fa-solid fa-lock"></i><h4>Access Restricted</h4><p>Only Administrators can manage users.</p></div>`;
    return;
  }
  await LT.loadData();

  const content = document.getElementById('page-content');
  content.appendChild(document.getElementById('users-template').content.cloneNode(true));

  renderTable();

  document.getElementById('searchInput').addEventListener('input', renderTable);
  document.getElementById('roleFilter').addEventListener('change', renderTable);
  document.getElementById('addUserBtn').addEventListener('click', () => openModal());
  document.getElementById('userModalClose').addEventListener('click', closeModal);
  document.getElementById('userCancelBtn').addEventListener('click', closeModal);
  document.getElementById('userModalOverlay').addEventListener('click', (e) => { if (e.target.id === 'userModalOverlay') closeModal(); });

  document.getElementById('userForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('uId').value;
    const payload = {
      name: document.getElementById('uName').value.trim(),
      email: document.getElementById('uEmail').value.trim(),
      role: document.getElementById('uRole').value,
      dept: document.getElementById('uDept').value.trim() || 'ECS',
    };
    const d = LT.data();
    if (id) {
      const idx = d.users.findIndex(u => u.id === parseInt(id));
      if (idx > -1) d.users[idx] = { ...d.users[idx], ...payload };
      LT.toast('User updated', 'success');
    } else {
      payload.id = Math.max(0, ...d.users.map(u => u.id)) + 1;
      d.users.push(payload);
      LT.toast('User added', 'success');
    }
    LT.save();
    closeModal();
    renderTable();
  });
});

function openModal(user) {
  document.getElementById('userForm').reset();
  document.getElementById('userModalTitle').textContent = user ? 'Edit User' : 'Add User';
  document.getElementById('uId').value = user ? user.id : '';
  document.getElementById('uName').value = user ? user.name : '';
  document.getElementById('uEmail').value = user ? user.email : '';
  document.getElementById('uRole').value = user ? user.role : 'Student';
  document.getElementById('uDept').value = user ? user.dept : '';
  document.getElementById('userModalOverlay').classList.add('open');
}
function closeModal() { document.getElementById('userModalOverlay').classList.remove('open'); }

function renderTable() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const roleF = document.getElementById('roleFilter').value;
  let users = LT.data().users.slice();
  if (q) users = users.filter(u => (u.name + u.email).toLowerCase().includes(q));
  if (roleF) users = users.filter(u => u.role === roleF);

  document.getElementById('tableBody').innerHTML = users.map(u => `
    <tr data-id="${u.id}">
      <td><div style="display:flex;align-items:center;gap:10px"><div class="user-avatar" style="width:32px;height:32px;font-size:11px">${LT.initials(u.name)}</div><span class="cell-primary">${u.name}</span></div></td>
      <td>${u.email}</td>
      <td><span class="chip">${u.role}</span></td>
      <td>${u.dept}</td>
      <td><div class="row-actions">
        <button class="edit-btn" title="Edit"><i class="fa-solid fa-pen"></i></button>
        <button class="danger delete-btn" title="Delete"><i class="fa-solid fa-trash"></i></button>
      </div></td>
    </tr>`).join('');

  document.querySelectorAll('#tableBody tr').forEach(tr => {
    const id = parseInt(tr.dataset.id);
    const user = LT.data().users.find(u => u.id === id);
    tr.querySelector('.edit-btn').addEventListener('click', () => openModal(user));
    tr.querySelector('.delete-btn').addEventListener('click', () => {
      if (!confirm(`Remove ${user.name} from users?`)) return;
      const d = LT.data();
      d.users = d.users.filter(u => u.id !== id);
      LT.save();
      LT.toast('User removed', 'success');
      renderTable();
    });
  });
}
