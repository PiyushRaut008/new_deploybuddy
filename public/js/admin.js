/* ============================================
   DEPLOYBUDDIES — ADMIN LOGIC
   Handles dashboard stats, orders list, status updates
   ============================================ */

document.addEventListener('DOMContentLoaded', async () => {
  // Check auth & role
  const user = getUser();
  if (!isLoggedIn() || !user || user.role !== 'admin') {
    window.location.href = 'index.html';
    return;
  }

  // Update navbar
  updateNavbarAuth();

  // Load initial data
  await loadStats();
  await loadOrders();

  // Search and Filter Listeners
  const searchInput = document.getElementById('searchOrders');
  const filterSelect = document.getElementById('filterStatus');

  let debounceTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      loadOrders(filterSelect.value, searchInput.value);
    }, 500);
  });

  filterSelect.addEventListener('change', () => {
    loadOrders(filterSelect.value, searchInput.value);
  });

  // Modal handlers
  const modalOverlay = document.getElementById('updateModalOverlay');
  const closeBtn = document.getElementById('closeUpdateModal');
  
  closeBtn.addEventListener('click', () => modalOverlay.classList.remove('show'));
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) modalOverlay.classList.remove('show');
  });

  // Handle Form Submit
  const updateForm = document.getElementById('updateOrderForm');
  updateForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('updateOrderId').value;
    const status = document.getElementById('updateStatus').value;
    const adminNote = document.getElementById('updateNote').value;
    const btn = document.getElementById('updateSubmitBtn');

    setLoading(btn, true);

    try {
      const res = await authFetch(`/api/admin/orders/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, adminNote })
      });

      if (!res.ok) throw new Error('Failed to update status');

      showToast('Order updated successfully!');
      modalOverlay.classList.remove('show');
      
      // Refresh data
      await loadStats();
      await loadOrders(filterSelect.value, searchInput.value);
    } catch (err) {
      console.error(err);
      showToast('Error updating order', 'error');
    } finally {
      setLoading(btn, false);
    }
  });
});

async function loadStats() {
  try {
    const res = await authFetch('/api/admin/stats');
    if (!res.ok) throw new Error('Failed to load stats');
    const stats = await res.json();

    const container = document.getElementById('adminStats');
    container.innerHTML = `
      <div class="stat-card">
        <div class="stat-card__icon" style="color: var(--text-primary)"><i class="fa-solid fa-layer-group"></i></div>
        <div class="stat-card__info">
          <span class="stat-card__label">Total Orders</span>
          <span class="stat-card__val">${stats.totalOrders}</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card__icon" style="color: #f59e0b"><i class="fa-solid fa-hourglass-start"></i></div>
        <div class="stat-card__info">
          <span class="stat-card__label">Pending</span>
          <span class="stat-card__val">${stats.pending}</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card__icon" style="color: #8b5cf6"><i class="fa-solid fa-gear"></i></div>
        <div class="stat-card__info">
          <span class="stat-card__label">Processing</span>
          <span class="stat-card__val">${stats.processing}</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card__icon" style="color: #10b981"><i class="fa-solid fa-check-double"></i></div>
        <div class="stat-card__info">
          <span class="stat-card__label">Completed</span>
          <span class="stat-card__val">${stats.completed}</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-card__icon" style="color: #3b82f6"><i class="fa-solid fa-users"></i></div>
        <div class="stat-card__info">
          <span class="stat-card__label">Total Users</span>
          <span class="stat-card__val">${stats.totalUsers}</span>
        </div>
      </div>
    `;
  } catch (err) {
    console.error(err);
  }
}

async function loadOrders(status = 'all', search = '') {
  const tbody = document.getElementById('ordersTbody');
  tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 40px;"><div class="spinner" style="margin: 0 auto;"></div></td></tr>`;

  try {
    let url = `/api/admin/orders?status=${status}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;

    const res = await authFetch(url);
    if (!res.ok) throw new Error('Failed to load orders');
    
    const orders = await res.json();
    
    if (orders.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 30px;">No orders found matching criteria.</td></tr>`;
      return;
    }

    tbody.innerHTML = '';
    orders.forEach(order => {
      const date = new Date(order.createdAt).toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
      });

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${date}</td>
        <td>
          <div class="font-weight: 600;">${order.projectName}</div>
          <div style="font-size: 0.8em; color: var(--text-muted)">${order.projectId}</div>
        </td>
        <td>
          <div>${order.customerName}</div>
          <div style="font-size: 0.85em; color: var(--text-muted)">
            <a href="mailto:${order.customerEmail}">${order.customerEmail}</a>
          </div>
          <div style="font-size: 0.85em; color: var(--text-muted)">${order.customerPhone}</div>
        </td>
        <td>
          <span class="status-badge badge-${order.status.toLowerCase()}">${order.status}</span>
        </td>
        <td>
          <button class="btn-icon" title="Update Status" onclick='openUpdateModal(${JSON.stringify(order).replace(/'/g, "&apos;")})'>
            <i class="fa-solid fa-pen-to-square"></i> Update
          </button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #ef4444; padding: 30px;">Failed to load orders.</td></tr>`;
  }
}

// Global function to be called from inline onclick
window.openUpdateModal = function(order) {
  document.getElementById('updateOrderId').value = order._id;
  document.getElementById('updateModalSubtitle').textContent = `Order: ${order.projectName} (${order.projectId})`;
  document.getElementById('updateStatus').value = order.status;
  document.getElementById('updateNote').value = order.adminNote || '';
  
  document.getElementById('updateModalOverlay').classList.add('show');
}
