/* ============================================
   DEPLOYBUDDIES — MY ORDERS LOGIC
   Fetches user orders and renders them
   ============================================ */

document.addEventListener('DOMContentLoaded', async () => {
  // Redirect if not logged in
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
    return;
  }

  const loadingEl = document.getElementById('ordersLoading');
  const listEl = document.getElementById('ordersList');
  const emptyEl = document.getElementById('ordersEmpty');

  try {
    const res = await authFetch('/api/orders/my');
    
    if (!res.ok) {
      if (res.status === 401) {
        logout(); // Token expired or invalid
        return;
      }
      throw new Error('Failed to fetch orders');
    }

    const orders = await res.json();
    loadingEl.style.display = 'none';

    if (orders.length === 0) {
      emptyEl.style.display = 'block';
    } else {
      renderOrders(orders, listEl);
      listEl.style.display = 'grid'; // using grid layout
    }
  } catch (err) {
    console.error(err);
    loadingEl.innerHTML = `<div class="auth-error" style="display:block"><i class="fa-solid fa-triangle-exclamation"></i> Error loading orders. Please refresh the page.</div>`;
  }
});

function renderOrders(orders, container) {
  container.innerHTML = '';
  
  orders.forEach(order => {
    const card = document.createElement('div');
    card.className = 'order-card';
    
    const date = new Date(order.createdAt).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });

    const statusDetails = getStatusDetails(order.status);
    
    card.innerHTML = `
      <div class="order-card__header">
        <div class="order-card__info">
          <h3>${order.projectName}</h3>
          <span class="order-id">ID: ${order.projectId}</span>
        </div>
        <div class="order-card__status status-${statusDetails.colorClass}">
          <i class="${statusDetails.icon}"></i> ${order.status}
        </div>
      </div>
      
      <div class="order-card__body">
        <div class="order-detail">
          <span class="detail-label">Date Placed</span>
          <span class="detail-value">${date}</span>
        </div>
        <div class="order-detail">
          <span class="detail-label">Contact</span>
          <span class="detail-value">${order.customerEmail}</span>
        </div>
      </div>
      
      ${renderStepper(order.status)}
      
      ${order.adminNote ? `
      <div class="order-note">
        <div class="note-label"><i class="fa-solid fa-comment-dots"></i> Update from Admin</div>
        <p>${order.adminNote}</p>
      </div>` : ''}
    `;
    
    container.appendChild(card);
  });
}

function getStatusDetails(status) {
  switch (status) {
    case 'Pending': return { colorClass: 'pending', icon: 'fa-solid fa-hourglass-start' };
    case 'Confirmed': return { colorClass: 'confirmed', icon: 'fa-solid fa-check-to-slot' };
    case 'Processing': return { colorClass: 'processing', icon: 'fa-solid fa-gear fa-spin' };
    case 'Delivered': return { colorClass: 'delivered', icon: 'fa-solid fa-box-open' };
    case 'Completed': return { colorClass: 'completed', icon: 'fa-solid fa-check-double' };
    case 'Cancelled': return { colorClass: 'cancelled', icon: 'fa-solid fa-xmark' };
    default: return { colorClass: 'pending', icon: 'fa-solid fa-circle-info' };
  }
}

function renderStepper(currentStatus) {
  if (currentStatus === 'Cancelled') {
    return `
      <div class="order-cancelled-msg">
        <i class="fa-solid fa-circle-xmark"></i> This order was cancelled.
      </div>
    `;
  }

  const steps = ['Pending', 'Confirmed', 'Processing', 'Delivered', 'Completed'];
  let currentIndex = steps.indexOf(currentStatus);
  if (currentIndex === -1) currentIndex = 0;

  let html = '<div class="order-stepper">';
  
  steps.forEach((step, index) => {
    let stateClass = '';
    if (index < currentIndex) stateClass = 'completed';
    else if (index === currentIndex) stateClass = 'active';
    else stateClass = 'pending';

    html += `
      <div class="step-item ${stateClass}">
        <div class="step-marker">
          ${index < currentIndex ? '<i class="fa-solid fa-check"></i>' : (index + 1)}
        </div>
        <div class="step-label">${step}</div>
      </div>
    `;
    
    if (index < steps.length - 1) {
      html += `<div class="step-connector ${index < currentIndex ? 'completed' : ''}"></div>`;
    }
  });

  html += '</div>';
  return html;
}
