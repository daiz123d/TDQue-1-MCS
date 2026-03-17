const API = window.location.origin;

const PAGE_TITLES = {
  dashboard: 'Điều hành hệ thống',
  books: 'Kho sách',
  categories: 'Danh mục',
  customers: 'Khách hàng',
  staff: 'Nhân viên vận hành',
  managers: 'Quản lý',
  orders: 'Đơn hàng',
  payments: 'Thanh toán',
  shipments: 'Vận chuyển',
  comments: 'Ratings & comments',
  recommend: 'Gợi ý AI',
  logs: 'System Logs'
};

const STATUS_TONES = {
  pending: 'warning',
  preparing: 'warning',
  in_transit: 'warning',
  confirmed: 'info',
  shipped: 'info',
  refunded: 'info',
  completed: 'success',
  delivered: 'success',
  online: 'info',
  cod: 'neutral',
  bank: 'warning',
  cashier: 'info',
  warehouse: 'warning',
  support: 'success',
  cancelled: 'danger',
  failed: 'danger',
  ERROR: 'danger',
  CRITICAL: 'danger',
  WARNING: 'warning',
  INFO: 'success',
  DEBUG: 'info'
};

const COVER_CLASSES = ['cover-theme-0', 'cover-theme-1', 'cover-theme-2', 'cover-theme-3', 'cover-theme-4', 'cover-theme-5'];
const SESSION_KEY = 'bookstore-console-session';
const ROLE_CONFIG = {
  admin: { label: 'Admin', tone: 'danger', permissions: ['write', 'delete', 'observe', 'manage'] },
  manager: { label: 'Manager', tone: 'warning', permissions: ['write', 'delete', 'observe', 'manage'] },
  staff: { label: 'Staff', tone: 'info', permissions: ['write'] },
  customer: { label: 'Customer', tone: 'info', permissions: [] },
  viewer: { label: 'Viewer', tone: 'neutral', permissions: [] }
};
const PAGE_ACCESS = {
  managers: ['admin', 'manager'],
  logs: ['admin', 'manager']
};

const state = {
  currentPage: 'dashboard',
  session: null,
  editingBookId: null,
  editingCustomerId: null,
  confirmAction: null,
  pagination: {
    books: { page: 1, size: 6 },
    customers: { page: 1, size: 8 },
    orders: { page: 1, size: 8 },
    logs: { page: 1, size: 8 }
  },
  books: [],
  categories: [],
  customers: [],
  staff: [],
  managers: [],
  orders: [],
  payments: [],
  shipments: [],
  comments: [],
  ratings: [],
  logs: []
};

const currencyFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0
});

const shortDateFormatter = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' });
const dateTimeFormatter = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

function asNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function formatMoney(value) {
  return currencyFormatter.format(asNumber(value));
}

function formatDate(value) {
  if (!value) return 'Chưa có';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Chưa có' : shortDateFormatter.format(date);
}

function formatDateTime(value) {
  if (!value) return 'Chưa có';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Chưa có' : dateTimeFormatter.format(date);
}

function truncate(value, maxLength = 110) {
  const text = String(value ?? '').trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}...` : text;
}

function statusTone(status) {
  return STATUS_TONES[status] || 'neutral';
}

function statusBadge(label, tone = 'neutral') {
  return `<span class="status-badge ${tone}">${escapeHtml(label)}</span>`;
}

function categoryName(categoryId) {
  const category = state.categories.find((item) => Number(item.id) === Number(categoryId));
  return category?.name || `Danh mục #${categoryId || '--'}`;
}

function stockTone(stock) {
  if (stock <= 5) return 'danger';
  if (stock <= 15) return 'warning';
  return 'success';
}

function emptyRow(colspan, message) {
  return `<tr><td colspan="${colspan}"><div class="empty-state compact"><i class="fa-regular fa-folder-open"></i><p>${escapeHtml(message)}</p></div></td></tr>`;
}

function emptyBlock(message, icon = 'fa-box-open') {
  return `<div class="empty-state"><i class="fa-solid ${icon}"></i><p>${escapeHtml(message)}</p></div>`;
}

function renderActivityItem(log) {
  return `
    <div class="activity-item">
      <div>${statusBadge(log.level || 'INFO', statusTone(log.level))}</div>
      <div>
        <span class="activity-meta">${escapeHtml(log.service || 'system')}</span>
        <div class="activity-message">${escapeHtml(log.message || 'Không có nội dung log')}</div>
      </div>
      <div class="activity-time">${escapeHtml(formatDateTime(log.timestamp))}</div>
    </div>
  `;
}

function renderRatingStars(stars) {
  const value = Math.max(1, Math.min(5, asNumber(stars)));
  return `<span class="rating-stars">${'★'.repeat(value)}${'☆'.repeat(5 - value)}</span>`;
}

function setNodeHtml(id, html) {
  const node = document.getElementById(id);
  if (node) node.innerHTML = html;
}

function setNodeText(id, value) {
  const node = document.getElementById(id);
  if (node) node.textContent = value;
}

async function api(path, method = 'GET', body = null) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' }
  };

  if (body) options.body = JSON.stringify(body);
  if (state.session?.token) {
    options.headers.Authorization = `Bearer ${state.session.token}`;
  }

  const response = await fetch(`${API}${path}`, options);
  const text = await response.text();
  let payload = null;

  try {
    payload = text ? JSON.parse(text) : null;
  } catch (error) {
    payload = text;
  }

  if (!response.ok) {
    if (response.status === 401) {
      if (state.session) {
        clearSession();
        applySessionUI();
        showAuthShell(true);
      }
      throw new Error('Session expired. Please sign in again.');
    }

    let message = payload?.detail || payload?.error || (typeof payload === 'string' ? payload : `HTTP ${response.status}`);
    if (typeof message === 'string' && message.toLowerCase().includes('<html')) {
      message = 'Authentication required. Please sign in again.';
    }
    throw new Error(message);
  }

  return payload;
}

function toast(message, type = 'success', title = type === 'success' ? 'Thành công' : 'Có lỗi xảy ra') {
  const wrapper = document.getElementById('toastWrap');
  const node = document.createElement('div');
  const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
  node.className = `toast ${type}`;
  node.innerHTML = `
    <i class="fa-solid ${icon}" style="color:${type === 'success' ? '#67d6a0' : '#f09488'}"></i>
    <div>
      <strong>${escapeHtml(title)}</strong>
      <p>${escapeHtml(message)}</p>
    </div>
  `;
  wrapper.appendChild(node);
  setTimeout(() => node.remove(), 3600);
}

function updateClock() {
  const now = new Date();
  const today = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  }).format(now);
  const sidebarTime = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(now);

  setNodeText('todayLabel', today);
  setNodeText('sidebarTime', `Đồng bộ lúc ${sidebarTime}`);
  setNodeText('gatewayLabel', window.location.host || 'localhost:8000');
}

function toggleSidebar(forceValue) {
  const shouldOpen = typeof forceValue === 'boolean'
    ? forceValue
    : !document.body.classList.contains('sidebar-open');
  document.body.classList.toggle('sidebar-open', shouldOpen);
}

function openModal(id) {
  document.getElementById(id)?.classList.add('show');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('show');
  if (id === 'modalBook') resetBookModal();
  if (id === 'modalOrder') resetOrderModal();
  if (id === 'modalCustomer') resetCustomerModal();
  if (id === 'modalConfirm') state.confirmAction = null;
}

function closeAllModals() {
  document.querySelectorAll('.modal-overlay.show').forEach((modal) => closeModal(modal.id));
}

function routeTo(page) {
  if (!state.session) {
    showAuthShell(true);
    return;
  }
  if (!PAGE_TITLES[page]) page = 'dashboard';
  if (!canAccessPage(page)) {
    toast('Vai trò hiện tại không được phép truy cập trang này.', 'error');
    page = 'dashboard';
  }
  if (page === 'dashboard') {
    history.replaceState(null, '', window.location.pathname);
    activatePage('dashboard');
    return;
  }
  if (window.location.hash === `#${page}`) {
    activatePage(page);
    return;
  }
  window.location.hash = page;
}

function activatePage(page) {
  const targetPage = PAGE_TITLES[page] ? page : 'dashboard';
  if (state.session && !canAccessPage(targetPage)) {
    toast('Vai trò hiện tại không được phép truy cập trang này.', 'error');
    return activatePage('dashboard');
  }
  state.currentPage = targetPage;

  document.querySelectorAll('.page').forEach((section) => {
    section.classList.toggle('active', section.id === `page-${targetPage}`);
  });

  document.querySelectorAll('.nav-item').forEach((button) => {
    button.classList.toggle('active', button.dataset.page === targetPage);
  });

  setNodeText('contextTitle', PAGE_TITLES[targetPage]);
  toggleSidebar(false);
  LOADERS[targetPage]?.();
}

function handleRoute() {
  const page = window.location.hash.replace('#', '') || 'dashboard';
  activatePage(page);
}

function updateGlobalCounts() {
  setNodeText('nav-badge-books', String(state.books.length));
  setNodeText('nav-badge-orders', String(state.orders.length));
  setNodeText('nav-badge-logs', String(state.logs.length));
}

function getRoleConfig(role = 'viewer') {
  return ROLE_CONFIG[role] || ROLE_CONFIG.viewer;
}

function hasPermission(permission) {
  return !!state.session && getRoleConfig(state.session.role).permissions.includes(permission);
}

function canAccessPage(page) {
  const allowedRoles = PAGE_ACCESS[page];
  if (!allowedRoles) return true;
  return !!state.session && allowedRoles.includes(state.session.role);
}

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    state.session = parsed && parsed.token ? parsed : null;
    if (parsed && !parsed.token) {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch (error) {
    state.session = null;
  }
}

function saveSession(session) {
  state.session = session;
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
  state.session = null;
  localStorage.removeItem(SESSION_KEY);
}

function showAuthShell(show) {
  document.getElementById('authShell').classList.toggle('show', show);
  document.body.classList.toggle('auth-required', show);
}

function applySessionUI() {
  const session = state.session;
  const role = getRoleConfig(session?.role);
  setNodeText('sessionName', session?.name || 'Chưa đăng nhập');
  const roleBadge = document.getElementById('sessionRoleBadge');
  roleBadge.className = `status-badge ${role.tone}`;
  roleBadge.textContent = role.label;

  document.querySelectorAll('[data-requires]').forEach((button) => {
    const allowed = hasPermission(button.dataset.requires);
    button.disabled = !allowed;
    button.title = allowed ? '' : 'Vai trò hiện tại không có quyền thao tác này';
  });

  document.querySelectorAll('.nav-item').forEach((button) => {
    const page = button.dataset.page;
    button.hidden = !canAccessPage(page);
  });
}

async function startSession() {
  const name = document.getElementById('loginName').value.trim() || 'Người dùng hệ thống';
  const role = document.getElementById('loginRole').value;

  const presetUsers = {
    admin: { username: 'admin', password: 'admin123' },
    manager: { username: 'manager', password: 'manager123' },
    staff: { username: 'staff', password: 'staff123' },
    customer: { username: 'customer', password: 'customer123' },
    viewer: { username: 'viewer', password: 'viewer123' }
  };
  const preset = presetUsers[role] || { username: 'customer', password: 'customer123' };

  try {
    await fetch(`${API}/auth/register/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: preset.username,
        password: preset.password,
        role,
        display_name: name
      })
    });
  } catch (error) {
    // ignore registration errors for existing users
  }

  try {
    const response = await fetch(`${API}/auth/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: preset.username, password: preset.password })
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload?.detail || 'Đăng nhập thất bại.');

    saveSession({
      name: payload.display_name || name,
      role: payload.role || role,
      token: payload.access,
      username: payload.username || preset.username
    });
    applySessionUI();
    showAuthShell(false);
    routeTo('dashboard');
    toast(`Logged in as ${getRoleConfig(payload.role || role).label}.`);
  } catch (error) {
    toast(error.message || 'Không đăng nhập được.', 'error', 'Đăng nhập thất bại');
  }
}

function logout() {
  clearSession();
  applySessionUI();
  showAuthShell(true);
  toast('Session ended.', 'success', 'Signed out');
}

function requirePermission(permission, message) {
  if (hasPermission(permission)) return true;
  toast(message || 'Bạn không có quyền thực hiện thao tác này.', 'error');
  return false;
}

function paginate(list, key) {
  const config = state.pagination[key];
  const totalPages = Math.max(1, Math.ceil(list.length / config.size));
  config.page = Math.min(config.page, totalPages);
  const start = (config.page - 1) * config.size;
  const items = list.slice(start, start + config.size);
  return {
    items,
    total: list.length,
    page: config.page,
    totalPages,
    start: list.length ? start + 1 : 0,
    end: Math.min(start + config.size, list.length)
  };
}

function renderPagination(targetId, key, info) {
  const target = document.getElementById(targetId);
  if (!target) return;
  if (info.totalPages <= 1) {
    target.innerHTML = info.total
      ? `<div class="pagination-meta">Hiển thị ${info.start}-${info.end} / ${info.total}</div>`
      : '';
    return;
  }

  const pages = [];
  for (let page = 1; page <= info.totalPages; page += 1) {
    if (page === 1 || page === info.totalPages || Math.abs(page - info.page) <= 1) pages.push(page);
  }
  const uniquePages = [...new Set(pages)];

  target.innerHTML = `
    <div class="pagination-meta">Hiển thị ${info.start}-${info.end} / ${info.total}</div>
    <div class="pagination-controls">
      <button class="pagination-btn" type="button" data-pagination="${key}" data-page-jump="${Math.max(1, info.page - 1)}" ${info.page === 1 ? 'disabled' : ''}>‹</button>
      ${uniquePages.map((page) => `<button class="pagination-btn ${page === info.page ? 'active' : ''}" type="button" data-pagination="${key}" data-page-jump="${page}">${page}</button>`).join('')}
      <button class="pagination-btn" type="button" data-pagination="${key}" data-page-jump="${Math.min(info.totalPages, info.page + 1)}" ${info.page === info.totalPages ? 'disabled' : ''}>›</button>
    </div>
  `;
}

function renderCardSkeleton(targetId, count = 6) {
  setNodeHtml(targetId, Array.from({ length: count }, () => '<div class="skeleton-card"></div>').join(''));
}

function renderTableSkeleton(targetId, rows = 5) {
  setNodeHtml(targetId, `
    <tr>
      <td colspan="12">
        <div class="skeleton-table">
          ${Array.from({ length: rows }, () => `
            <div class="skeleton-row">
              <div class="skeleton-line"></div>
              <div class="skeleton-line"></div>
              <div class="skeleton-line"></div>
              <div class="skeleton-line"></div>
            </div>`).join('')}
        </div>
      </td>
    </tr>
  `);
}

function renderActivitySkeleton(targetId, count = 5) {
  setNodeHtml(targetId, Array.from({ length: count }, () => `
    <div class="skeleton-log">
      <div class="skeleton-line"></div>
      <div class="skeleton-line"></div>
      <div class="skeleton-line"></div>
    </div>`).join(''));
}

function resetBookModal() {
  state.editingBookId = null;
  setNodeText('bookModalTitle', 'Thêm sách mới');
  setNodeText('bookModalDesc', 'Nhập thông tin đầu sách để đẩy trực tiếp vào book-service.');
  setNodeText('submitBookLabel', 'Thêm sách');
  ['bTitle', 'bAuthor', 'bPrice', 'bStock', 'bDesc', 'bIsbn', 'bPublished'].forEach((id) => {
    const node = document.getElementById(id);
    if (node) node.value = '';
  });
  const categorySelect = document.getElementById('bCat');
  if (categorySelect && categorySelect.options.length) categorySelect.selectedIndex = 0;
}

function resetCustomerModal() {
  state.editingCustomerId = null;
  setNodeText('customerModalTitle', 'Thêm khách hàng');
  setNodeText('customerModalDesc', 'Tạo hồ sơ khách hàng mới và khởi tạo cart tự động ở backend.');
  setNodeText('submitCustomerLabel', 'Tạo khách hàng');
  ['cName', 'cEmail', 'cAddr', 'cPhone'].forEach((id) => {
    const node = document.getElementById(id);
    if (node) node.value = '';
  });
}

async function ensureCategories(force = false) {
  if (!force && state.categories.length) return state.categories;
  state.categories = await api('/catalog/categories/');
  populateCategorySelectors();
  return state.categories;
}

async function ensureBooks(force = false) {
  if (!force && state.books.length) return state.books;
  state.books = await api('/book/books/');
  return state.books;
}

async function ensureCustomers(force = false) {
  if (!force && state.customers.length) return state.customers;
  state.customers = await api('/customer/customers/');
  return state.customers;
}

function populateCategorySelectors() {
  const options = state.categories.length
    ? state.categories.map((category) => `<option value="${category.id}">${escapeHtml(category.name)}</option>`).join('')
    : '<option value="">Chưa có danh mục</option>';

  setNodeHtml('bCat', options);
  setNodeHtml('book-category-filter', '<option value="">Tất cả danh mục</option>' + options);
  setNodeHtml('rec-cat', '<option value="">Tất cả danh mục</option>' + options);
}

function populateOrderSelectors() {
  const customers = state.customers.length
    ? state.customers.map((customer) => `<option value="${customer.id}">#${customer.id} - ${escapeHtml(customer.name)}</option>`).join('')
    : '<option value="">No customers</option>';

  setNodeHtml('oCustomer', customers);

  const rows = document.querySelectorAll('#orderItemsList .order-item-row');
  rows.forEach((row) => {
    const bookSelect = row.querySelector('.order-item-book');
    if (!bookSelect) return;
    const currentValue = bookSelect.value;
    bookSelect.innerHTML = getOrderBookOptions(currentValue);
  });

  syncOrderForm();
}

function getOrderBookOptions(selectedBookId = '') {
  const selectedId = String(selectedBookId || '');
  if (!state.books.length) return '<option value="">No books available</option>';
  return state.books.map((book) => {
    const bookId = String(book.id);
    const selected = bookId === selectedId ? 'selected' : '';
    return `<option value="${bookId}" ${selected}>#${bookId} - ${escapeHtml(book.title)} (${escapeHtml(String(book.stock))} in stock)</option>`;
  }).join('');
}

function createOrderItemRow(selectedBookId = '', quantity = 1) {
  const row = document.createElement('div');
  row.className = 'order-item-row';
  row.innerHTML = `
    <select class="input-shell order-item-book">${getOrderBookOptions(selectedBookId)}</select>
    <input class="input-shell order-item-qty" type="number" min="1" value="${Math.max(1, asNumber(quantity || 1))}">
    <div class="order-item-meta">
      <span class="order-item-unit">Unit price: --</span>
      <strong class="order-item-subtotal">Subtotal: --</strong>
    </div>
    <button class="btn-ghost order-item-remove" type="button" data-order-item-remove title="Remove item">
      <i class="fa-solid fa-trash"></i>
    </button>
  `;
  return row;
}

function updateOrderRemoveButtons() {
  const rows = document.querySelectorAll('#orderItemsList .order-item-row');
  const shouldDisable = rows.length <= 1;
  rows.forEach((row) => {
    const removeButton = row.querySelector('[data-order-item-remove]');
    if (!removeButton) return;
    removeButton.disabled = shouldDisable;
  });
}

function refreshOrderItemRow(row) {
  const bookSelect = row.querySelector('.order-item-book');
  const quantityInput = row.querySelector('.order-item-qty');
  const unitNode = row.querySelector('.order-item-unit');
  const subtotalNode = row.querySelector('.order-item-subtotal');
  if (!bookSelect || !quantityInput || !unitNode || !subtotalNode) return 0;

  const quantity = Math.max(1, asNumber(quantityInput.value || 1));
  quantityInput.value = String(quantity);

  const selectedBook = state.books.find((book) => Number(book.id) === Number(bookSelect.value));
  if (!selectedBook) {
    unitNode.textContent = 'Unit price: --';
    subtotalNode.textContent = 'Subtotal: --';
    return 0;
  }

  const unitPrice = asNumber(selectedBook.price);
  const subtotal = unitPrice * quantity;
  unitNode.textContent = `Unit price: ${formatMoney(unitPrice)}`;
  subtotalNode.textContent = `Subtotal: ${formatMoney(subtotal)}`;
  return subtotal;
}

function refreshOrderSummary() {
  const rows = document.querySelectorAll('#orderItemsList .order-item-row');
  let total = 0;
  rows.forEach((row) => {
    total += refreshOrderItemRow(row);
  });

  const totalInput = document.getElementById('oTotal');
  if (totalInput) totalInput.value = String(Math.round(total));
  updateOrderRemoveButtons();
  return total;
}

function addOrderItemRow(selectedBookId = '', quantity = 1) {
  const list = document.getElementById('orderItemsList');
  if (!list) return;
  const fallbackBookId = selectedBookId || (state.books[0] ? String(state.books[0].id) : '');
  list.appendChild(createOrderItemRow(fallbackBookId, quantity));
  refreshOrderSummary();
}

function resetOrderModal() {
  const customerSelect = document.getElementById('oCustomer');
  if (customerSelect && customerSelect.options.length) customerSelect.selectedIndex = 0;

  const addressInput = document.getElementById('oAddr');
  if (addressInput) addressInput.value = '';

  const list = document.getElementById('orderItemsList');
  if (list) {
    list.innerHTML = '';
    addOrderItemRow();
  }

  syncOrderForm();
}

function syncOrderForm() {
  const customerId = document.getElementById('oCustomer')?.value;
  const customer = state.customers.find((item) => Number(item.id) === Number(customerId));
  const addressInput = document.getElementById('oAddr');

  if (customer && addressInput && !addressInput.value.trim()) {
    addressInput.value = customer.address || '';
  }

  refreshOrderSummary();
}

async function prepareBookModal() {
  if (!requirePermission('write', 'Vai trò hiện tại không thể tạo hoặc sửa sách.')) return;
  await ensureCategories();
  openModal('modalBook');
}

async function prepareOrderModal() {
  if (!requirePermission('write', 'Vai trò hiện tại không thể tạo đơn hàng.')) return;
  await Promise.all([ensureCustomers(), ensureBooks()]);
  populateOrderSelectors();
  resetOrderModal();
  openModal('modalOrder');
}

function prepareCustomerModal() {
  if (!requirePermission('write', 'Vai trò hiện tại không thể tạo hoặc sửa khách hàng.')) return;
  openModal('modalCustomer');
}

function renderBookCard(book, index) {
  const stock = asNumber(book.stock);
  const tone = stockTone(stock);
  const barWidth = Math.min(100, Math.max(10, stock * 5));
  const actionHtml = hasPermission('write') || hasPermission('delete')
    ? `
      <div class="book-card-actions">
        ${hasPermission('write') ? `<button class="btn-ghost" type="button" data-book-edit="${book.id}"><i class="fa-solid fa-pen"></i> Sửa</button>` : ''}
        ${hasPermission('delete') ? `<button class="btn-ghost" type="button" data-book-delete="${book.id}"><i class="fa-solid fa-trash"></i> Xóa</button>` : ''}
      </div>` : '';
  return `
    <article class="book-card">
      <div class="book-cover ${COVER_CLASSES[index % COVER_CLASSES.length]}">
        <span class="book-cover-tag">${escapeHtml(categoryName(book.category_id))}</span>
        <div class="book-cover-icon"><i class="fa-solid fa-book-journal-whills"></i></div>
      </div>
      <div class="book-content">
        <div class="book-card-top">
          <div>
            <h3>${escapeHtml(book.title)}</h3>
            <p>${escapeHtml(book.author)}</p>
          </div>
          ${statusBadge(stock > 0 ? 'Đang bán' : 'Hết hàng', stock > 0 ? 'success' : 'danger')}
        </div>

        <p class="book-desc">${escapeHtml(book.description ? truncate(book.description, 140) : 'Chưa có mô tả cho đầu sách này.')}</p>

        <div class="book-metadata">
          <span><i class="fa-solid fa-barcode"></i>${escapeHtml(book.isbn || 'Chưa có ISBN')}</span>
          <span><i class="fa-regular fa-calendar"></i>${escapeHtml(book.published_date ? formatDate(book.published_date) : 'Chưa có ngày XB')}</span>
        </div>

        <div class="book-card-footer">
          <div class="price-block">
            <span>Giá bán</span>
            <strong>${escapeHtml(formatMoney(book.price))}</strong>
          </div>
          <div class="stock-block">
            <div class="stock-head">
              <span>Tồn kho</span>
              <strong>${escapeHtml(String(stock))}</strong>
            </div>
            <div class="stock-bar">
              <span class="${tone}" style="width:${barWidth}%"></span>
            </div>
          </div>
        </div>
        ${actionHtml}
      </div>
    </article>
  `;
}

function renderBooks(list) {
  if (!list.length) {
    setNodeHtml('books-grid', emptyBlock('Chưa có đầu sách nào để hiển thị.', 'fa-book-open'));
    return;
  }
  setNodeHtml('books-grid', list.map(renderBookCard).join(''));
}

function getFilteredBooks() {
  const search = (document.getElementById('book-search')?.value || '').trim().toLowerCase();
  const categoryId = document.getElementById('book-category-filter')?.value || '';
  return state.books.filter((book) => {
    const matchesText = !search || book.title.toLowerCase().includes(search) || book.author.toLowerCase().includes(search);
    const matchesCategory = !categoryId || String(book.category_id) === categoryId;
    return matchesText && matchesCategory;
  });
}

function renderBooksPage(resetPage = false) {
  if (resetPage) state.pagination.books.page = 1;
  const filtered = getFilteredBooks();
  const config = state.pagination.books;
  const totalPages = Math.max(1, Math.ceil(filtered.length / config.size));
  config.page = Math.min(config.page, totalPages);
  const start = (config.page - 1) * config.size;
  const pageInfo = {
    items: filtered.slice(start, start + config.size),
    total: filtered.length,
    page: config.page,
    totalPages,
    start: filtered.length ? start + 1 : 0,
    end: Math.min(start + config.size, filtered.length)
  };
  renderBooks(pageInfo.items);
  renderPagination('books-pagination', 'books', pageInfo);
  setNodeText('books-summary', `${filtered.length} / ${state.books.length} đầu sách`);
}

async function openBookEditor(id) {
  if (!requirePermission('write', 'Vai trò hiện tại không thể sửa sách.')) return;
  await ensureCategories();
  await ensureBooks();
  const book = state.books.find((item) => Number(item.id) === Number(id));
  if (!book) {
    toast('Không tìm thấy sách cần chỉnh sửa.', 'error');
    return;
  }
  state.editingBookId = book.id;
  setNodeText('bookModalTitle', `Cập nhật sách #${book.id}`);
  setNodeText('bookModalDesc', 'Điều chỉnh metadata, giá bán và tồn kho của đầu sách hiện có.');
  setNodeText('submitBookLabel', 'Lưu thay đổi');
  document.getElementById('bTitle').value = book.title || '';
  document.getElementById('bAuthor').value = book.author || '';
  document.getElementById('bPrice').value = asNumber(book.price) || '';
  document.getElementById('bStock').value = asNumber(book.stock);
  document.getElementById('bCat').value = book.category_id || '';
  document.getElementById('bDesc').value = book.description || '';
  document.getElementById('bIsbn').value = book.isbn || '';
  document.getElementById('bPublished').value = book.published_date || '';
  openModal('modalBook');
}

async function openCustomerEditor(id) {
  if (!requirePermission('write', 'Vai trò hiện tại không thể sửa khách hàng.')) return;
  await ensureCustomers();
  const customer = state.customers.find((item) => Number(item.id) === Number(id));
  if (!customer) {
    toast('Không tìm thấy khách hàng cần chỉnh sửa.', 'error');
    return;
  }
  state.editingCustomerId = customer.id;
  setNodeText('customerModalTitle', `Cập nhật khách hàng #${customer.id}`);
  setNodeText('customerModalDesc', 'Điều chỉnh hồ sơ liên hệ và thông tin giao nhận của khách hàng.');
  setNodeText('submitCustomerLabel', 'Lưu thay đổi');
  document.getElementById('cName').value = customer.name || '';
  document.getElementById('cEmail').value = customer.email || '';
  document.getElementById('cAddr').value = customer.address || '';
  document.getElementById('cPhone').value = customer.phone || '';
  openModal('modalCustomer');
}

function showConfirm({ title, message, actionLabel = 'Xác nhận', actionTone = 'danger', onConfirm }) {
  state.confirmAction = onConfirm;
  setNodeText('confirmTitle', title);
  setNodeText('confirmMessage', message);
  const actionButton = document.getElementById('confirmActionButton');
  actionButton.className = `btn btn-${actionTone}`;
  actionButton.textContent = actionLabel;
  openModal('modalConfirm');
}

async function deleteBook(id) {
  if (!requirePermission('delete', 'Vai trò hiện tại không thể xóa sách.')) return;
  const book = state.books.find((item) => Number(item.id) === Number(id));
  showConfirm({
    title: 'Xóa sách',
    message: `Bạn sắp xóa "${book?.title || `#${id}`}". Thao tác này sẽ gỡ bản ghi khỏi book-service.`,
    actionLabel: 'Xóa sách',
    onConfirm: async () => {
      await api(`/book/books/${id}/`, 'DELETE');
      toast('Book deleted successfully.');
      await Promise.allSettled([loadDashboard(), loadBooks()]);
    }
  });
}

async function deleteCustomer(id) {
  if (!requirePermission('delete', 'Vai trò hiện tại không thể xóa khách hàng.')) return;
  const customer = state.customers.find((item) => Number(item.id) === Number(id));
  showConfirm({
    title: 'Xóa khách hàng',
    message: `Bạn sắp xóa hồ sơ "${customer?.name || `#${id}`}". Hãy chắc chắn không còn phụ thuộc nghiệp vụ.`,
    actionLabel: 'Xóa khách hàng',
    onConfirm: async () => {
      await api(`/customer/customers/${id}/`, 'DELETE');
      toast('Customer deleted successfully.');
      await Promise.allSettled([loadDashboard(), loadCustomers()]);
    }
  });
}

async function openOrderDetail(id) {
  await Promise.all([ensureCustomers(), ensureBooks(), state.payments.length ? Promise.resolve() : loadPayments(), state.shipments.length ? Promise.resolve() : loadShipments(), state.orders.length ? Promise.resolve() : loadOrders()]);
  const order = state.orders.find((item) => Number(item.id) === Number(id));
  if (!order) {
    toast('Không tìm thấy đơn hàng.', 'error');
    return;
  }
  const customer = state.customers.find((item) => Number(item.id) === Number(order.customer_id));
  const payment = state.payments.find((item) => Number(item.order_id) === Number(order.id));
  const shipment = state.shipments.find((item) => Number(item.order_id) === Number(order.id));
  const itemsHtml = (order.items || []).length
    ? order.items.map((item) => {
        const book = state.books.find((entry) => Number(entry.id) === Number(item.book_id));
        return `
          <div class="detail-item">
            <div class="cell-title">${escapeHtml(item.book_title || book?.title || `Sách #${item.book_id}`)}</div>
            <div class="cell-sub">Book ID: ${escapeHtml(String(item.book_id))} · Số lượng: ${escapeHtml(String(item.quantity))}</div>
            <div class="cell-sub">Đơn giá: ${escapeHtml(formatMoney(item.price))}</div>
          </div>`;
      }).join('')
    : emptyBlock('Đơn hàng chưa có danh sách items.', 'fa-box');

  setNodeHtml('orderDetailContent', `
    <div class="detail-grid">
      <div class="detail-card">
        <h4>Thông tin đơn</h4>
        <div class="detail-list">
          <div class="detail-row"><span>Mã đơn</span><strong>#${escapeHtml(String(order.id))}</strong></div>
          <div class="detail-row"><span>Khách hàng</span><strong>${escapeHtml(customer?.name || `Khách #${order.customer_id}`)}</strong></div>
          <div class="detail-row"><span>Trạng thái</span>${statusBadge(order.status, statusTone(order.status))}</div>
          <div class="detail-row"><span>Tổng tiền</span><strong>${escapeHtml(formatMoney(order.total_price))}</strong></div>
          <div class="detail-row"><span>Ngày tạo</span><strong>${escapeHtml(formatDateTime(order.created_at))}</strong></div>
          <div class="detail-row"><span>Địa chỉ</span><strong>${escapeHtml(order.shipping_address || 'Chưa có')}</strong></div>
        </div>
      </div>
      <div class="detail-card">
        <h4>Thanh toán & vận chuyển</h4>
        <div class="detail-list">
          <div class="detail-row"><span>Payment</span>${payment ? statusBadge(payment.status, statusTone(payment.status)) : statusBadge('Chưa tạo', 'warning')}</div>
          <div class="detail-row"><span>Phương thức</span><strong>${escapeHtml(payment?.method || 'Chưa có')}</strong></div>
          <div class="detail-row"><span>Shipment</span>${shipment ? statusBadge(shipment.status, statusTone(shipment.status)) : statusBadge('Chưa tạo', 'warning')}</div>
          <div class="detail-row"><span>Tracking</span><strong>${escapeHtml(shipment?.tracking_number || 'Chưa có')}</strong></div>
          <div class="detail-row"><span>Khách email</span><strong>${escapeHtml(customer?.email || 'Chưa có')}</strong></div>
        </div>
      </div>
    </div>
    <div class="detail-card" style="margin-top:18px">
      <h4>Danh sách items</h4>
      <div class="detail-items">${itemsHtml}</div>
    </div>
  `);
  openModal('modalOrderDetail');
}

function filterBooks() {
  renderBooksPage(true);
}

async function loadDashboard() {
  try {
    const [books, categories, customers, orders, payments, shipments, logs] = await Promise.all([
      api('/book/books/'),
      api('/catalog/categories/'),
      api('/customer/customers/'),
      api('/order/orders/'),
      api('/payment/payments/'),
      api('/ship/shipments/'),
      api('/log/logs/')
    ]);

    state.books = books;
    state.categories = categories;
    state.customers = customers;
    state.orders = orders;
    state.payments = payments;
    state.shipments = shipments;
    state.logs = logs;

    populateCategorySelectors();
    updateGlobalCounts();

    const totalStock = books.reduce((sum, book) => sum + asNumber(book.stock), 0);
    const pendingOrders = orders.filter((order) => order.status === 'pending').length;
    const activeShipments = shipments.filter((shipment) => ['preparing', 'in_transit'].includes(shipment.status)).length;
    const completedPayments = payments.filter((payment) => payment.status === 'completed').length;
    const paymentRate = payments.length ? Math.round((completedPayments / payments.length) * 100) : 0;

    setNodeText('hero-stock', totalStock.toLocaleString('vi-VN'));
    setNodeText('hero-pending-orders', String(pendingOrders + activeShipments));
    setNodeText('hero-payment-rate', `${paymentRate}%`);
    setNodeText('stat-books', String(books.length));
    setNodeText('stat-customers', String(customers.length));
    setNodeText('stat-orders', String(orders.length));
    setNodeText('stat-logs', String(logs.length));

    setNodeHtml('dash-books', books.length
      ? books.slice(0, 5).map((book) => `
          <tr>
            <td><div class="cell-title">${escapeHtml(book.title)}</div><div class="cell-sub">${escapeHtml(book.author)}</div></td>
            <td>${statusBadge(categoryName(book.category_id), 'neutral')}</td>
            <td>${escapeHtml(formatMoney(book.price))}</td>
            <td>${statusBadge(`${book.stock} tồn`, stockTone(asNumber(book.stock)))}</td>
          </tr>`).join('')
      : emptyRow(4, 'Chưa có dữ liệu sách.'));

    setNodeHtml('dash-orders', orders.length
      ? orders.slice(0, 5).map((order) => `
          <tr>
            <td>${statusBadge(`#${order.id}`, 'neutral')}</td>
            <td>Khách #${escapeHtml(String(order.customer_id))}</td>
            <td>${escapeHtml(formatMoney(order.total_price))}</td>
            <td>${statusBadge(order.status, statusTone(order.status))}</td>
          </tr>`).join('')
      : emptyRow(4, 'Chưa có đơn hàng nào.'));

    setNodeHtml('dash-customers', customers.length
      ? customers.slice(0, 5).map((customer) => `
          <tr>
            <td><div class="cell-title">${escapeHtml(customer.name)}</div><div class="cell-sub">${escapeHtml(customer.address || 'Chưa có địa chỉ')}</div></td>
            <td class="soft-text">${escapeHtml(customer.email)}</td>
            <td>${escapeHtml(customer.phone || 'Chưa có')}</td>
            <td class="soft-text">${escapeHtml(formatDate(customer.created_at))}</td>
          </tr>`).join('')
      : emptyRow(4, 'Chưa có khách hàng nào.'));

    setNodeText('dash-log-count', `${logs.length} events`);
    setNodeHtml('dash-logs', logs.length
      ? logs.slice(0, 6).map(renderActivityItem).join('')
      : emptyBlock('Chưa có log nào trong hệ thống.', 'fa-wave-square'));
  } catch (error) {
    toast(`Không thể tải dashboard: ${error.message}`, 'error');
  }
}

async function loadBooks() {
  try {
    renderCardSkeleton('books-grid');
    const [books, categories] = await Promise.all([api('/book/books/'), api('/catalog/categories/')]);
    state.books = books;
    state.categories = categories;
    populateCategorySelectors();
    updateGlobalCounts();
    renderBooksPage();
    setNodeText('books-low-stock', String(books.filter((book) => asNumber(book.stock) <= 5).length));
  } catch (error) {
    setNodeHtml('books-grid', emptyBlock('Không tải được danh sách sách.', 'fa-triangle-exclamation'));
    toast(`Không thể tải kho sách: ${error.message}`, 'error');
  }
}

async function loadCategories() {
  try {
    const categories = await api('/catalog/categories/');
    state.categories = categories;
    populateCategorySelectors();
    setNodeText('categories-summary', `${categories.length} danh mục`);
    setNodeText('categories-note', `${categories.length} mục`);
    setNodeHtml('cat-tbody', categories.length
      ? categories.map((category) => `
          <tr>
            <td>${statusBadge(`#${category.id}`, 'neutral')}</td>
            <td><div class="cell-title">${escapeHtml(category.name)}</div></td>
            <td class="soft-text">${escapeHtml(category.description || 'Chưa có mô tả')}</td>
            <td class="soft-text">${escapeHtml(formatDate(category.created_at))}</td>
          </tr>`).join('')
      : emptyRow(4, 'Chưa có danh mục nào.'));
  } catch (error) {
    setNodeHtml('cat-tbody', emptyRow(4, 'Không tải được danh mục.'));
    toast(`Không thể tải danh mục: ${error.message}`, 'error');
  }
}

async function loadCustomers() {
  try {
    renderTableSkeleton('cust-tbody');
    const customers = await api('/customer/customers/');
    state.customers = customers;
    const pageInfo = paginate(customers, 'customers');
    setNodeText('customers-summary', `${customers.length} khách hàng`);
    setNodeText('customers-note', `${customers.length} bản ghi`);
    setNodeHtml('cust-tbody', customers.length
      ? pageInfo.items.map((customer) => `
          <tr>
            <td>${statusBadge(`#${customer.id}`, 'neutral')}</td>
            <td><div class="cell-title">${escapeHtml(customer.name)}</div></td>
            <td class="soft-text">${escapeHtml(customer.email)}</td>
            <td class="soft-text">${escapeHtml(customer.address || 'Chưa có địa chỉ')}</td>
            <td>${escapeHtml(customer.phone || 'Chưa có')}</td>
            <td class="soft-text">${escapeHtml(formatDate(customer.created_at))}</td>
            <td>
              <div class="btn-row">
                ${hasPermission('write') ? `<button class="btn-ghost" type="button" data-customer-edit="${customer.id}">Sửa</button>` : ''}
                ${hasPermission('delete') ? `<button class="btn-ghost" type="button" data-customer-delete="${customer.id}">Xóa</button>` : ''}
              </div>
            </td>
          </tr>`).join('')
      : emptyRow(7, 'Chưa có khách hàng nào.'));
    renderPagination('customers-pagination', 'customers', pageInfo);
  } catch (error) {
    setNodeHtml('cust-tbody', emptyRow(7, 'Không tải được khách hàng.'));
    toast(`Không thể tải khách hàng: ${error.message}`, 'error');
  }
}

async function loadStaff() {
  try {
    const staff = await api('/staff/staff/');
    state.staff = staff;
    setNodeText('staff-summary', `${staff.length} nhân viên`);
    setNodeText('staff-note', `${staff.length} bản ghi`);
    setNodeHtml('staff-tbody', staff.length
      ? staff.map((member) => `
          <tr>
            <td>${statusBadge(`#${member.id}`, 'neutral')}</td>
            <td><div class="cell-title">${escapeHtml(member.name)}</div></td>
            <td class="soft-text">${escapeHtml(member.email)}</td>
            <td>${statusBadge(member.role, statusTone(member.role))}</td>
            <td>${escapeHtml(member.department || 'Chưa gán')}</td>
            <td>${escapeHtml(member.phone || 'Chưa có')}</td>
          </tr>`).join('')
      : emptyRow(6, 'Chưa có nhân viên nào.'));
  } catch (error) {
    setNodeHtml('staff-tbody', emptyRow(6, 'Không tải được danh sách nhân viên.'));
    toast(`Không thể tải nhân viên: ${error.message}`, 'error');
  }
}

async function loadManagers() {
  try {
    const managers = await api('/manager/managers/');
    state.managers = managers;
    setNodeText('managers-summary', `${managers.length} quản lý`);
    setNodeText('managers-note', `${managers.length} bản ghi`);
    setNodeHtml('mgr-tbody', managers.length
      ? managers.map((manager) => `
          <tr>
            <td>${statusBadge(`#${manager.id}`, 'neutral')}</td>
            <td><div class="cell-title">${escapeHtml(manager.name)}</div></td>
            <td class="soft-text">${escapeHtml(manager.email)}</td>
            <td>${escapeHtml(manager.department || 'Chưa gán')}</td>
            <td>${escapeHtml(manager.phone || 'Chưa có')}</td>
            <td class="soft-text">${escapeHtml(formatDate(manager.created_at))}</td>
          </tr>`).join('')
      : emptyRow(6, 'Chưa có quản lý nào.'));
  } catch (error) {
    setNodeHtml('mgr-tbody', emptyRow(6, 'Không tải được quản lý.'));
    toast(`Không thể tải quản lý: ${error.message}`, 'error');
  }
}

async function loadOrders() {
  try {
    renderTableSkeleton('order-tbody');
    const orders = await api('/order/orders/');
    state.orders = orders;
    const pageInfo = paginate(orders, 'orders');
    updateGlobalCounts();
    setNodeText('orders-summary', `${orders.length} đơn hàng`);
    setNodeText('orders-note', `${orders.length} bản ghi`);
    setNodeHtml('order-tbody', orders.length
      ? pageInfo.items.map((order) => `
          <tr>
            <td>${statusBadge(`#${order.id}`, 'neutral')}</td>
            <td>Khách #${escapeHtml(String(order.customer_id))}</td>
            <td>${statusBadge(`${order.items?.length || 0} items`, 'neutral')}</td>
            <td>${escapeHtml(formatMoney(order.total_price))}</td>
            <td>${statusBadge(order.status, statusTone(order.status))}</td>
            <td class="soft-text">${escapeHtml(order.shipping_address || 'Chưa có địa chỉ')}</td>
            <td class="soft-text">${escapeHtml(formatDate(order.created_at))}</td>
            <td><button class="btn-ghost" type="button" data-order-detail="${order.id}">Chi tiết</button></td>
          </tr>`).join('')
      : emptyRow(8, 'Chưa có đơn hàng nào.'));
    renderPagination('orders-pagination', 'orders', pageInfo);
  } catch (error) {
    setNodeHtml('order-tbody', emptyRow(8, 'Không tải được đơn hàng.'));
    toast(`Không thể tải đơn hàng: ${error.message}`, 'error');
  }
}

async function loadPayments() {
  try {
    const payments = await api('/payment/payments/');
    state.payments = payments;
    setNodeText('payments-summary', `${payments.length} giao dịch`);
    setNodeText('payments-note', `${payments.length} bản ghi`);
    setNodeHtml('pay-tbody', payments.length
      ? payments.map((payment) => `
          <tr>
            <td>${statusBadge(`#${payment.id}`, 'neutral')}</td>
            <td>Đơn #${escapeHtml(String(payment.order_id))}</td>
            <td>${escapeHtml(formatMoney(payment.amount))}</td>
            <td>${statusBadge(payment.method, statusTone(payment.method))}</td>
            <td>${statusBadge(payment.status, statusTone(payment.status))}</td>
            <td class="soft-text">${escapeHtml(formatDate(payment.created_at))}</td>
          </tr>`).join('')
      : emptyRow(6, 'Chưa có giao dịch nào.'));
  } catch (error) {
    setNodeHtml('pay-tbody', emptyRow(6, 'Không tải được giao dịch.'));
    toast(`Không thể tải thanh toán: ${error.message}`, 'error');
  }
}

async function loadShipments() {
  try {
    const shipments = await api('/ship/shipments/');
    state.shipments = shipments;
    setNodeText('shipments-summary', `${shipments.length} vận đơn`);
    setNodeText('shipments-note', `${shipments.length} bản ghi`);
    setNodeHtml('ship-tbody', shipments.length
      ? shipments.map((shipment) => `
          <tr>
            <td>${statusBadge(`#${shipment.id}`, 'neutral')}</td>
            <td>Đơn #${escapeHtml(String(shipment.order_id))}</td>
            <td>${escapeHtml(shipment.tracking_number || 'Chưa có')}</td>
            <td>${statusBadge(shipment.status, statusTone(shipment.status))}</td>
            <td class="soft-text">${escapeHtml(shipment.address || 'Chưa có địa chỉ')}</td>
            <td class="soft-text">${escapeHtml(formatDate(shipment.updated_at || shipment.created_at))}</td>
          </tr>`).join('')
      : emptyRow(6, 'Chưa có vận đơn nào.'));
  } catch (error) {
    setNodeHtml('ship-tbody', emptyRow(6, 'Không tải được vận chuyển.'));
    toast(`Không thể tải vận chuyển: ${error.message}`, 'error');
  }
}

async function loadComments() {
  try {
    const [comments, ratings] = await Promise.all([api('/comment/comments/'), api('/comment/ratings/')]);
    state.comments = comments;
    state.ratings = ratings;
    setNodeText('feedback-summary', `${comments.length + ratings.length} phản hồi`);
    setNodeText('comments-note', `${comments.length} mục`);
    setNodeText('ratings-note', `${ratings.length} mục`);
    setNodeHtml('cmt-tbody', comments.length
      ? comments.map((comment) => `
          <tr>
            <td>Sách #${escapeHtml(String(comment.book_id))}</td>
            <td>KH #${escapeHtml(String(comment.customer_id))}</td>
            <td class="soft-text">${escapeHtml(comment.content || 'Chưa có nội dung')}</td>
            <td class="soft-text">${escapeHtml(formatDate(comment.created_at))}</td>
          </tr>`).join('')
      : emptyRow(4, 'Chưa có bình luận nào.'));
    setNodeHtml('rat-tbody', ratings.length
      ? ratings.map((rating) => `
          <tr>
            <td>Sách #${escapeHtml(String(rating.book_id))}</td>
            <td>KH #${escapeHtml(String(rating.customer_id))}</td>
            <td>${renderRatingStars(rating.stars)}</td>
            <td class="soft-text">${escapeHtml(formatDate(rating.created_at))}</td>
          </tr>`).join('')
      : emptyRow(4, 'No ratings yet.'));
  } catch (error) {
    toast(`Không thể tải phản hồi: ${error.message}`, 'error');
  }
}

async function loadRecommendPage() {
  try {
    await ensureCategories();
    await loadRecommend();
  } catch (error) {
    setNodeHtml('rec-grid', emptyBlock('Không thể tải cấu hình gợi ý.', 'fa-robot'));
    toast(`Không thể mở trang gợi ý: ${error.message}`, 'error');
  }
}

async function loadRecommend() {
  try {
    const categoryId = document.getElementById('rec-cat')?.value || '';
    const limit = Math.min(20, Math.max(1, asNumber(document.getElementById('rec-limit')?.value || 5)));
    let url = `/recommend/recommend/?limit=${limit}`;
    if (categoryId) url += `&category_id=${categoryId}`;
    const data = await api(url);
    const recommendations = data?.recommendations || [];

    setNodeText('rec-total', String(recommendations.length));
    setNodeText('recommend-summary', `${recommendations.length} kết quả`);
    setNodeHtml('rec-grid', recommendations.length
      ? recommendations.map(renderBookCard).join('')
      : emptyBlock('Không có gợi ý phù hợp với bộ lọc hiện tại.', 'fa-robot'));
  } catch (error) {
    setNodeHtml('rec-grid', emptyBlock('Không tải được dữ liệu gợi ý.', 'fa-robot'));
    toast(`Không thể tải gợi ý: ${error.message}`, 'error');
  }
}

async function loadLogs() {
  try {
    renderActivitySkeleton('log-list');
    const logs = await api('/log/logs/');
    state.logs = logs;
    const pageInfo = paginate(logs, 'logs');
    updateGlobalCounts();
    setNodeText('logs-summary', `${logs.length} logs`);
    setNodeText('logs-note', `${logs.length} bản ghi`);
    setNodeHtml('log-list', logs.length
      ? pageInfo.items.map(renderActivityItem).join('')
      : emptyBlock('Chưa có log nào trong hệ thống.', 'fa-wave-square'));
    renderPagination('logs-pagination', 'logs', pageInfo);
  } catch (error) {
    setNodeHtml('log-list', emptyBlock('Không tải được log hệ thống.', 'fa-triangle-exclamation'));
    toast(`Không thể tải logs: ${error.message}`, 'error');
  }
}

async function addBook() {
  if (!requirePermission('write', 'Vai trò hiện tại không thể lưu thay đổi sách.')) return;
  const body = {
    title: document.getElementById('bTitle').value.trim(),
    author: document.getElementById('bAuthor').value.trim(),
    price: document.getElementById('bPrice').value,
    stock: Math.max(0, asNumber(document.getElementById('bStock').value)),
    category_id: asNumber(document.getElementById('bCat').value) || 1,
    description: document.getElementById('bDesc').value.trim(),
    isbn: document.getElementById('bIsbn').value.trim(),
    published_date: document.getElementById('bPublished').value || null
  };

  if (!body.title || !body.author || !body.price) {
    toast('Vui lòng nhập tối thiểu tên sách, tác giả và giá bán.', 'error');
    return;
  }

  try {
    const isEditing = !!state.editingBookId;
    const response = await api(isEditing ? `/book/books/${state.editingBookId}/` : '/book/books/', isEditing ? 'PUT' : 'POST', body);
    toast(isEditing ? `Updated book "${response.title}".` : `Created book "${response.title}".`);
    closeModal('modalBook');
    await Promise.allSettled([loadDashboard(), loadBooks()]);
  } catch (error) {
    toast(`Không thể thêm sách: ${error.message}`, 'error');
  }
}

async function addCustomer() {
  if (!requirePermission('write', 'Vai trò hiện tại không thể lưu thay đổi khách hàng.')) return;
  const body = {
    name: document.getElementById('cName').value.trim(),
    email: document.getElementById('cEmail').value.trim(),
    address: document.getElementById('cAddr').value.trim(),
    phone: document.getElementById('cPhone').value.trim()
  };

  if (!body.name || !body.email || !body.address) {
    toast('Vui lòng nhập họ tên, email và địa chỉ.', 'error');
    return;
  }

  try {
    const isEditing = !!state.editingCustomerId;
    const response = await api(isEditing ? `/customer/customers/${state.editingCustomerId}/` : '/customer/customers/', isEditing ? 'PUT' : 'POST', body);
    toast(isEditing ? `Updated customer "${response.name}".` : `Created customer "${response.name}".`);
    closeModal('modalCustomer');
    await Promise.allSettled([loadDashboard(), loadCustomers()]);
  } catch (error) {
    toast(`Không thể tạo khách hàng: ${error.message}`, 'error');
  }
}

async function addOrder() {
  if (!requirePermission('write', 'Vai trò hiện tại không thể tạo đơn hàng.')) return;
  const customerId = asNumber(document.getElementById('oCustomer').value);
  const shippingAddress = document.getElementById('oAddr').value.trim();
  const rows = document.querySelectorAll('#orderItemsList .order-item-row');
  const items = [];
  let totalPrice = 0;

  for (const row of rows) {
    const bookSelect = row.querySelector('.order-item-book');
    const quantityInput = row.querySelector('.order-item-qty');
    const bookId = asNumber(bookSelect?.value || 0);
    const quantity = Math.max(1, asNumber(quantityInput?.value || 1));

    if (!bookId) {
      toast('Please select a book for every order item row.', 'error');
      return;
    }

    const selectedBook = state.books.find((book) => Number(book.id) === bookId);
    if (!selectedBook) {
      toast('One or more selected books are invalid.', 'error');
      return;
    }

    const unitPrice = asNumber(selectedBook.price);
    totalPrice += unitPrice * quantity;
    items.push({
      book_id: bookId,
      book_title: selectedBook.title || '',
      quantity,
      price: unitPrice
    });
  }

  if (!customerId || !shippingAddress || !items.length || totalPrice <= 0) {
    toast('Please choose customer, add at least one book, and provide shipping address.', 'error');
    return;
  }

  try {
    const response = await api('/order/orders/', 'POST', {
      customer_id: customerId,
      total_price: Math.round(totalPrice),
      shipping_address: shippingAddress,
      status: 'pending',
      items
    });
    toast(`Created order #${response.id}.`);
    closeModal('modalOrder');
    await Promise.allSettled([loadDashboard(), loadOrders(), loadPayments(), loadShipments()]);
  } catch (error) {
    toast(`Không thể tạo đơn hàng: ${error.message}`, 'error');
  }
}

function refreshCurrentPage() {
  LOADERS[state.currentPage]?.();
}

const LOADERS = {
  dashboard: loadDashboard,
  books: loadBooks,
  categories: loadCategories,
  customers: loadCustomers,
  staff: loadStaff,
  managers: loadManagers,
  orders: loadOrders,
  payments: loadPayments,
  shipments: loadShipments,
  comments: loadComments,
  recommend: loadRecommendPage,
  logs: loadLogs
};

document.getElementById('menuButton').addEventListener('click', () => toggleSidebar());
document.getElementById('sidebarBackdrop').addEventListener('click', () => toggleSidebar(false));
document.getElementById('refreshButton').addEventListener('click', refreshCurrentPage);
document.getElementById('logoutButton').addEventListener('click', logout);
document.getElementById('loginButton').addEventListener('click', startSession);
document.getElementById('recommendButton').addEventListener('click', loadRecommend);
document.getElementById('submitBookButton').addEventListener('click', addBook);
document.getElementById('submitCustomerButton').addEventListener('click', addCustomer);
document.getElementById('submitOrderButton').addEventListener('click', addOrder);
document.getElementById('confirmActionButton').addEventListener('click', async () => {
  if (!state.confirmAction) return;
  try {
    await state.confirmAction();
  } catch (error) {
    toast(error.message || 'Thao tác không thành công.', 'error');
  } finally {
    state.confirmAction = null;
    closeModal('modalConfirm');
  }
});
document.getElementById('oCustomer').addEventListener('change', syncOrderForm);
document.getElementById('addOrderItemButton').addEventListener('click', () => {
  if (!state.books.length) {
    toast('No books available to add.', 'error');
    return;
  }
  addOrderItemRow();
});

const orderItemsList = document.getElementById('orderItemsList');
orderItemsList.addEventListener('change', (event) => {
  if (event.target.closest('.order-item-book') || event.target.closest('.order-item-qty')) {
    syncOrderForm();
  }
});
orderItemsList.addEventListener('input', (event) => {
  if (event.target.closest('.order-item-qty')) {
    syncOrderForm();
  }
});
orderItemsList.addEventListener('click', (event) => {
  const removeButton = event.target.closest('[data-order-item-remove]');
  if (!removeButton) return;
  removeButton.closest('.order-item-row')?.remove();
  if (!orderItemsList.querySelector('.order-item-row')) {
    addOrderItemRow();
  }
  syncOrderForm();
});

document.getElementById('loginName').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') startSession();
});

document.querySelectorAll('[data-login-preset]').forEach((button) => {
  button.addEventListener('click', () => {
    const role = button.dataset.loginPreset;
    document.getElementById('loginRole').value = role;
    document.getElementById('loginName').value = getRoleConfig(role).label;
  });
});

document.querySelectorAll('.nav-item').forEach((button) => {
  button.addEventListener('click', () => routeTo(button.dataset.page));
});

document.querySelectorAll('[data-open-modal]').forEach((button) => {
  button.addEventListener('click', async () => {
    const modalId = button.dataset.openModal;
    if (modalId === 'modalBook') {
      await prepareBookModal();
      return;
    }
    if (modalId === 'modalOrder') {
      await prepareOrderModal();
      return;
    }
    if (modalId === 'modalCustomer') {
      prepareCustomerModal();
      return;
    }
    openModal(modalId);
  });
});

document.querySelectorAll('[data-close-modal]').forEach((button) => {
  button.addEventListener('click', () => closeModal(button.dataset.closeModal));
});

document.querySelectorAll('.modal-overlay').forEach((modal) => {
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal(modal.id);
  });
});

document.addEventListener('click', (event) => {
  const paginationButton = event.target.closest('[data-page-jump]');
  if (paginationButton) {
    const key = paginationButton.dataset.pagination;
    state.pagination[key].page = Number(paginationButton.dataset.pageJump);
    if (key === 'books') renderBooksPage();
    else if (key === 'customers') loadCustomers();
    else if (key === 'orders') loadOrders();
    else if (key === 'logs') loadLogs();
    return;
  }

  const bookEditButton = event.target.closest('[data-book-edit]');
  if (bookEditButton) {
    openBookEditor(bookEditButton.dataset.bookEdit);
    return;
  }

  const bookDeleteButton = event.target.closest('[data-book-delete]');
  if (bookDeleteButton) {
    deleteBook(bookDeleteButton.dataset.bookDelete);
    return;
  }

  const customerEditButton = event.target.closest('[data-customer-edit]');
  if (customerEditButton) {
    openCustomerEditor(customerEditButton.dataset.customerEdit);
    return;
  }

  const customerDeleteButton = event.target.closest('[data-customer-delete]');
  if (customerDeleteButton) {
    deleteCustomer(customerDeleteButton.dataset.customerDelete);
    return;
  }

  const orderDetailButton = event.target.closest('[data-order-detail]');
  if (orderDetailButton) {
    openOrderDetail(orderDetailButton.dataset.orderDetail);
  }
});

window.addEventListener('hashchange', handleRoute);
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeAllModals();
    toggleSidebar(false);
  }
});

loadSession();
applySessionUI();
updateClock();
setInterval(updateClock, 60000);
if (!state.session) {
  showAuthShell(true);
} else {
  showAuthShell(false);
  handleRoute();
}
