document.addEventListener('DOMContentLoaded', async () => {
  const session = LT.renderShell('labs');
  if (!session) return;
  await LT.loadData();
  const content = document.getElementById('page-content');
  content.appendChild(document.getElementById('labs-template').content.cloneNode(true));
  renderLabs();
  document.getElementById('addEqBtn').addEventListener('click', () => {
    EquipmentUI.openAddModal((id, payload) => {
      const d = LT.data();
      payload.id = d.nextId++;
      payload.maintenanceHistory = []; payload.borrowHistory = [];
      d.equipment.push(payload);
      LT.save();
      LT.toast('Equipment added successfully', 'success');
      renderLabs();
    });
  });
});
function renderLabs() {
  const grid = document.getElementById('labsGrid');
  grid.innerHTML = LT.LABS.map(l => {
    const st = LT.labStats(l.id);
    const hl = LT.healthLabel(st.health);
    return `
    <div class="lab-card hover-lift">
      <div class="lab-card-top">
        <div class="health-ring">${st.health}%</div>
        <div class="lab-id">${l.id}</div>
        <div class="lab-name">${l.fullName}</div>
      </div>
      <div class="lab-card-body">
        <div class="lab-stat-row"><span class="k">Equipment Count</span><span class="v">${st.count}</span></div>
        <div class="lab-stat-row"><span class="k">Asset Value</span><span class="v">${LT.money(st.value)}</span></div>
        <div class="lab-stat-row"><span class="k">Health Score</span><span class="v">${hl.text}</span></div>
        <div class="lab-stat-row"><span class="k">Status</span><span class="badge ${st.health >= 75 ? 'badge-working' : st.health >= 55 ? 'badge-maintenance' : 'badge-faulty'}">${hl.text}</span></div>
      </div>
      <div class="lab-card-foot">
        <a class="btn btn-outline btn-block" href="laboratory.html?lab=${encodeURIComponent(l.id)}"><i class="fa-solid fa-door-open"></i> Open Laboratory</a>
      </div>
    </div>`;
  }).join('');
}
