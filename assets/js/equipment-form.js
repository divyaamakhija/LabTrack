/* ============================================================
   LabTrack Pro — Shared Equipment Add/Edit modal + details drawer
   ============================================================ */
(function () {
  let initialized = false;
  let onModalSubmit = null;
  let editingId = null;

  function ensureDom() {
    if (initialized) return;
    initialized = true;

    const modalHtml = `
    <div class="modal-overlay" id="eqModalOverlay">
      <div class="modal">
        <div class="modal-head"><h3 id="eqModalTitle">Add Equipment</h3><button class="modal-close" id="eqModalClose"><i class="fa-solid fa-xmark"></i></button></div>
        <form id="eqForm">
          <input type="hidden" id="eqId" />
          <div class="form-row">
            <div class="form-group"><label>Equipment Name *</label><input class="form-control" id="eqName" required /></div>
            <div class="form-group"><label>GRR Number</label><input class="form-control" id="eqGrr" /></div>
          </div>
          <div class="form-group"><label>Description</label><input class="form-control" id="eqDescription" /></div>
          <div class="form-row">
            <div class="form-group"><label>Quantity *</label><input type="number" min="0" class="form-control" id="eqQuantity" required /></div>
            <div class="form-group"><label>Cost / Unit (₹) *</label><input type="number" min="0" class="form-control" id="eqCost" required /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label>Purchase Year</label><input class="form-control" id="eqPurchaseYear" placeholder="e.g. 2019" /></div>
            <div class="form-group"><label>Supplier</label><input class="form-control" id="eqSupplier" /></div>
          </div>
          <div class="form-group"><label>PO Number</label><input class="form-control" id="eqPoNumber" /></div>
          <div class="form-row">
            <div class="form-group"><label>Laboratory *</label>
              <select class="form-control" id="eqLaboratory" required></select>
            </div>
            <div class="form-group"><label>Status *</label>
              <select class="form-control" id="eqStatus" required>
                <option>Working</option><option>Maintenance</option><option>Faulty</option><option>Scrap</option>
              </select>
            </div>
          </div>
          <div class="modal-foot">
            <button type="button" class="btn btn-ghost" id="eqCancelBtn">Cancel</button>
            <button type="submit" class="btn btn-primary ripple-btn" id="eqSubmitBtn"><i class="fa-solid fa-check"></i> Save Equipment</button>
          </div>
        </form>
      </div>
    </div>
    <div class="drawer-overlay" id="eqDrawerOverlay"></div>
    <div class="drawer" id="eqDrawer">
      <div class="drawer-head">
        <div>
          <h3 id="drwName">—</h3>
          <p id="drwSub">—</p>
        </div>
        <button class="modal-close" id="drawerCloseBtn"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="drawer-body" id="drawerBody"></div>
      <div class="drawer-foot">
        <button class="btn btn-outline btn-block" id="drwEditBtn"><i class="fa-solid fa-pen"></i> Edit</button>
        <button class="btn btn-block danger btn-outline" id="drwDeleteBtn"><i class="fa-solid fa-trash"></i> Delete</button>
      </div>
    </div>`;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    const labSelect = document.getElementById('eqLaboratory');
    labSelect.innerHTML = LT.LABS.map(l => `<option value="${l.id}">${l.id}</option>`).join('');

    document.getElementById('eqModalClose').addEventListener('click', closeModal);
    document.getElementById('eqCancelBtn').addEventListener('click', closeModal);
    document.getElementById('eqModalOverlay').addEventListener('click', (e) => { if (e.target.id === 'eqModalOverlay') closeModal(); });

    document.getElementById('eqForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const payload = {
        name: document.getElementById('eqName').value.trim(),
        grr: document.getElementById('eqGrr').value.trim(),
        description: document.getElementById('eqDescription').value.trim(),
        quantity: parseInt(document.getElementById('eqQuantity').value) || 0,
        cost: parseFloat(document.getElementById('eqCost').value) || 0,
        purchaseYear: document.getElementById('eqPurchaseYear').value.trim(),
        supplier: document.getElementById('eqSupplier').value.trim(),
        poNumber: document.getElementById('eqPoNumber').value.trim(),
        laboratory: document.getElementById('eqLaboratory').value,
        status: document.getElementById('eqStatus').value,
      };
      if (onModalSubmit) onModalSubmit(editingId, payload);
      closeModal();
    });

    document.getElementById('drawerCloseBtn').addEventListener('click', closeDrawer);
    document.getElementById('eqDrawerOverlay').addEventListener('click', closeDrawer);
  }

  function closeModal() { document.getElementById('eqModalOverlay').classList.remove('open'); }

  function openAddModal(callback) {
    ensureDom();
    onModalSubmit = callback;
    editingId = null;
    document.getElementById('eqForm').reset();
    document.getElementById('eqModalTitle').textContent = 'Add Equipment';
    document.getElementById('eqStatus').value = 'Working';
    document.getElementById('eqModalOverlay').classList.add('open');
  }

  function openEditModal(item, callback) {
    ensureDom();
    onModalSubmit = callback;
    editingId = item.id;
    document.getElementById('eqModalTitle').textContent = 'Edit Equipment';
    document.getElementById('eqName').value = item.name || '';
    document.getElementById('eqGrr').value = item.grr || '';
    document.getElementById('eqDescription').value = item.description || '';
    document.getElementById('eqQuantity').value = item.quantity || 0;
    document.getElementById('eqCost').value = item.cost || 0;
    document.getElementById('eqPurchaseYear').value = item.purchaseYear || '';
    document.getElementById('eqSupplier').value = item.supplier || '';
    document.getElementById('eqPoNumber').value = item.poNumber || '';
    document.getElementById('eqLaboratory').value = item.laboratory || LT.LABS[0].id;
    document.getElementById('eqStatus').value = item.status || 'Working';
    document.getElementById('eqModalOverlay').classList.add('open');
  }

  function openDrawer(item, onEdit, onDelete) {
    ensureDom();
    document.getElementById('drwName').textContent = item.name;
    document.getElementById('drwSub').textContent = `${item.laboratory} · GRR ${item.grr || '—'}`;

    const maintHist = (item.maintenanceHistory || []);
    const borrowHist = (item.borrowHistory || []);

    document.getElementById('drawerBody').innerHTML = `
      <div class="drawer-row"><span class="k">GRR Number</span><span class="v">${item.grr || '—'}</span></div>
      <div class="drawer-row"><span class="k">Description</span><span class="v">${item.description || '—'}</span></div>
      <div class="drawer-row"><span class="k">Quantity</span><span class="v">${item.quantity}</span></div>
      <div class="drawer-row"><span class="k">Purchase Year</span><span class="v">${item.purchaseYear || '—'}</span></div>
      <div class="drawer-row"><span class="k">Supplier</span><span class="v">${item.supplier || '—'}</span></div>
      <div class="drawer-row"><span class="k">Purchase Order</span><span class="v">${item.poNumber || '—'}</span></div>
      <div class="drawer-row"><span class="k">Current Status</span><span class="v"><span class="badge ${LT.statusBadgeClass(item.status)}">${item.status}</span></span></div>
      <div class="drawer-row"><span class="k">Asset Value</span><span class="v">${LT.moneyFull((item.quantity || 0) * (item.cost || 0))}</span></div>

      <div class="drawer-section-title">Maintenance History</div>
      ${maintHist.length ? maintHist.map(h => `<div class="drawer-hist-item">${h.date || ''} — ${h.note || h}</div>`).join('') : '<div class="drawer-hist-item">No maintenance history recorded.</div>'}

      <div class="drawer-section-title">Borrow History</div>
      ${borrowHist.length ? borrowHist.map(h => `<div class="drawer-hist-item">${h.date || ''} — ${h.note || h}</div>`).join('') : '<div class="drawer-hist-item">No borrow history recorded.</div>'}

      <div class="drawer-section-title">QR Code</div>
      <div class="drawer-qr"><i class="fa-solid fa-qrcode"></i></div>
    `;

    document.getElementById('drwEditBtn').onclick = () => { closeDrawer(); onEdit(item); };
    document.getElementById('drwDeleteBtn').onclick = () => { onDelete(item); };

    document.getElementById('eqDrawerOverlay').classList.add('open');
    document.getElementById('eqDrawer').classList.add('open');
  }

  function closeDrawer() {
    const overlay = document.getElementById('eqDrawerOverlay');
    const drawer = document.getElementById('eqDrawer');
    if (overlay) overlay.classList.remove('open');
    if (drawer) drawer.classList.remove('open');
  }

  window.EquipmentUI = { openAddModal, openEditModal, openDrawer, closeDrawer };
})();
