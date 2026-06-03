// ============================================
// APP.JS - Main Application Logic
// Kurnia Buku Polman Management System
// ============================================

// ---- Global State ----
let currentUser = null;
let currentProfile = null;
let currentPage = 'dashboard';

// Pagination states
const trxState = { data: [], filtered: [], page: 1, perPage: 4 };
const invState = { data: [], filtered: [], page: 1, perPage: 4 };
const staffState = { data: [], attendance: [], filtered: [], page: 1, perPage: 4 };
const viewAllState = { data: [], filtered: [], page: 1, perPage: 7 };

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
    showPageLoading(true);
    try {
        await checkAuth();
        initSidebar();
        initModals();
        initFilters();
        initMiscButtons();
        initFAQ();
        await loadDashboard();
    } catch (err) {
        console.error('Initialization error:', err);
        showToast('Gagal memuat aplikasi. Silakan refresh halaman.', 'error');
    } finally {
        showPageLoading(false);
    }
});

// ============================================
// PAGE LOADING OVERLAY
// ============================================
function showPageLoading(show) {
    const overlay = document.getElementById('pageLoadingOverlay');
    if (!overlay) return;
    if (show) {
        overlay.classList.remove('hidden');
        overlay.style.display = 'flex';
    } else {
        overlay.classList.add('hidden');
        setTimeout(() => { overlay.style.display = 'none'; }, 300);
    }
}

// ============================================
// MISC BUTTONS (Notif, Settings, Support)
// ============================================
function initMiscButtons() {
    document.getElementById('userAvatarBtn')?.addEventListener('click', () => {
        showToast(`Login sebagai: ${currentProfile?.full_name || currentUser?.email || 'User'}`, 'info');
    });

    // Navbar tabs
    document.querySelectorAll('.nav-tab[data-tab]').forEach(tab => {
        tab.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.nav-tab').forEach(t => {
                t.classList.remove('active');
                t.setAttribute('aria-selected', 'false');
            });
            tab.classList.add('active');
            tab.setAttribute('aria-selected', 'true');
            // Could switch to analytics view
            if (tab.dataset.tab === 'analytics') {
                navigateTo('reports');
            } else {
                navigateTo('dashboard');
            }
        });
    });
}

async function checkAuth() {
    try {
        if (!window.supabaseClient) {
            throw new Error('Supabase client tidak tersedia. Periksa koneksi internet.');
        }
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (!session) {
            // Cegah loop - pastikan tidak sudah di index.html
            if (!window.location.pathname.includes('index.html') && window.location.pathname !== '/' && window.location.pathname !== '') {
                window.location.href = 'index.html';
            }
            return null;
        }
        currentUser = session.user;

        // Load profile
        try {
            const { data: profile, error: profileError } = await supabaseClient
                .from('profiles')
                .select('*')
                .eq('id', currentUser.id)
                .single();

            if (profileError) {
                console.warn('Profile load warning:', profileError.message);
            }
            currentProfile = profile;
        } catch (profileErr) {
            console.warn('Could not load profile:', profileErr.message);
        }
        updateUserUI();
    } catch (err) {
        console.error('Auth error:', err);
        if (!window.location.pathname.includes('index.html') && window.location.pathname !== '/' && window.location.pathname !== '') {
            window.location.href = 'index.html';
        }
    }
}

function updateUserUI() {
    const name = currentProfile?.full_name || currentUser?.email || 'User';
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    const el = document.getElementById('userAvatarInitial');
    if (el) el.textContent = initials;
}

// ============================================
// SIDEBAR NAVIGATION
// ============================================
function initSidebar() {
    // Sidebar links
    const links = document.querySelectorAll('.sidebar-link[data-page]');
    links.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            navigateTo(page);
        });
    });

    // Bottom nav links
    const bottomLinks = document.querySelectorAll('.bottom-nav-link[data-page]');
    bottomLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            navigateTo(page);
        });
    });

    // Logout
    document.getElementById('nav-logout')?.addEventListener('click', async (e) => {
        e.preventDefault();
        try {
            if (window.supabaseClient) {
                await supabaseClient.auth.signOut();
            }
        } catch (err) {
            console.warn('Logout error:', err.message);
        }
        window.location.href = 'index.html';
    });


    // View All Transactions Link
    document.getElementById('viewAllTransactionsLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        openViewAllTransactionsModal();
    });

    // Manage Staff Link
    document.getElementById('manageStaffLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo('staff');
    });

    // View Ledger Link
    document.getElementById('viewLedgerLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo('transactions');
    });
}

function navigateTo(page) {
    currentPage = page;

    // Update sidebar
    document.querySelectorAll('.sidebar-link[data-page]').forEach(l => l.classList.remove('active'));
    document.querySelector(`.sidebar-link[data-page="${page}"]`)?.classList.add('active');

    // Update bottom nav
    document.querySelectorAll('.bottom-nav-link[data-page]').forEach(l => l.classList.remove('active'));
    document.querySelector(`.bottom-nav-link[data-page="${page}"]`)?.classList.add('active');

    // Update pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(`page-${page}`)?.classList.add('active');

    // Load page data
    switch (page) {
        case 'dashboard': loadDashboard(); break;
        case 'transactions': loadTransactions(); break;
        case 'inventory': loadInventory(); break;
        case 'staff': loadStaffPresence(); break;
        case 'reports': loadReports(); break;
    }
}

// ============================================
// TOAST NOTIFICATIONS
// ============================================
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const iconMap = { success: 'check-circle', error: 'exclamation-circle', info: 'info-circle', warning: 'exclamation-triangle' };
    toast.innerHTML = `<i class="fas fa-${iconMap[type] || 'info-circle'}" aria-hidden="true"></i> ${message}`;
    toast.setAttribute('role', 'alert');
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// ============================================
// HELPERS
// ============================================
function formatCurrency(amount) {
    const abs = Math.abs(amount);
    return 'Rp ' + abs.toLocaleString('id-ID');
}

function formatDate(dateStr) {
    const d = new Date(dateStr);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDateShort(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function generateTrxId() {
    return 'TRX-' + Math.floor(10000 + Math.random() * 90000);
}

function generateBookCode() {
    return 'KB-' + Math.floor(100 + Math.random() * 900);
}

function getCategoryBadgeClass(cat) {
    const map = {
        'Penjualan Buku': 'badge-green',
        'Pendapatan': 'badge-green',
        'Sales': 'badge-green',
        'Operasional': 'badge-red',
        'Inventaris': 'badge-amber',
        'Inventory': 'badge-amber',
        'Payroll': 'badge-purple',
        'Software': 'badge-blue',
        'Utility': 'badge-cyan',
        'Lainnya': 'badge-dark',
        'INVENTORY': 'badge-amber',
        'SALES': 'badge-green',
        'UTILITY': 'badge-cyan'
    };
    return map[cat] || 'badge-dark';
}

function getStatusBadgeClass(status) {
    const map = {
        'completed': 'badge-dark',
        'paid': 'badge-green',
        'pending': 'badge-amber'
    };
    return map[status] || 'badge-dark';
}

// ============================================
// DASHBOARD
// ============================================
let revenueChartInstance = null;

async function loadDashboard() {
    // Show skeleton/loading in tables
    const tbody = document.getElementById('dashRecentTransactions');
    if (tbody) tbody.innerHTML = renderSkeletonRows(5, 5);

    try {
        // Load transactions
        const { data: transactions, error: trxError } = await supabaseClient
            .from('transactions')
            .select('*')
            .order('date', { ascending: false });

        if (trxError) throw trxError;

        const trx = transactions || [];

        const totalIncome = trx.filter(t => t.type === 'pemasukan').reduce((s, t) => s + t.amount, 0);
        const totalExpense = trx.filter(t => t.type === 'pengeluaran').reduce((s, t) => s + t.amount, 0);
        const balance = totalIncome - totalExpense;

        document.getElementById('dashTotalIncome').textContent = formatCurrency(totalIncome);
        document.getElementById('dashTotalExpense').textContent = formatCurrency(totalExpense);
        document.getElementById('dashBalance').textContent = formatCurrency(balance);

        // Recent transactions (top 5)
        const recent = trx.slice(0, 5);
        if (recent.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="empty-state"><i class="fas fa-inbox" aria-hidden="true"></i><p>Belum ada data transaksi</p></td></tr>`;
        } else {
            tbody.innerHTML = recent.map(t => `
                <tr>
                    <td class="cell-id">${escapeHtml(t.transaction_id)}</td>
                    <td class="cell-date">${formatDate(t.date)}</td>
                    <td class="cell-desc">${escapeHtml(t.description)}</td>
                    <td>${escapeHtml(t.category)}</td>
                    <td class="cell-amount ${t.type === 'pemasukan' ? 'income' : 'expense'}">
                        ${t.type === 'pemasukan' ? '+' : '-'} ${formatCurrency(t.amount)}
                    </td>
                </tr>
            `).join('');
        }

        // Revenue Chart
        renderRevenueChart(trx);

        // Staff Presence
        try {
            const { data: staffData } = await supabaseClient.from('staff').select('*').eq('is_active', true);
            const today = new Date().toISOString().split('T')[0];
            const { data: todayAttendance } = await supabaseClient
                .from('attendance')
                .select('*, staff(*)')
                .order('date', { ascending: false })
                .limit(10);

            const staffPresenceEl = document.getElementById('dashStaffPresence');
            const latestAttendance = todayAttendance || [];

            // Get unique staff with latest attendance
            const staffMap = new Map();
            latestAttendance.forEach(a => {
                if (!staffMap.has(a.staff_id) && a.staff) {
                    staffMap.set(a.staff_id, { name: a.staff.name, status: a.status });
                }
            });

            // If no attendance data, show staff list from staff table
            if (staffMap.size === 0 && staffData) {
                staffData.slice(0, 5).forEach(s => {
                    staffMap.set(s.id, { name: s.name, status: 'Hadir' });
                });
            }

            if (staffMap.size === 0) {
                staffPresenceEl.innerHTML = '<div class="empty-state"><p>Belum ada data staf</p></div>';
            } else {
                staffPresenceEl.innerHTML = Array.from(staffMap.values()).slice(0, 5).map(s => `
                    <div class="staff-item">
                        <span class="staff-item-name">${escapeHtml(s.name)}</span>
                        <span class="status-badge status-${s.status.toLowerCase()}">${s.status.toUpperCase()}</span>
                    </div>
                `).join('');
            }
        } catch (staffErr) {
            console.warn('Staff presence load error:', staffErr);
            const staffPresenceEl = document.getElementById('dashStaffPresence');
            if (staffPresenceEl) staffPresenceEl.innerHTML = '<div class="empty-state"><p>Gagal memuat data staf</p></div>';
        }

    } catch (err) {
        console.error('Dashboard error:', err);
        showToast('Gagal memuat dashboard. Periksa koneksi internet Anda.', 'error');
    }
}

// Skeleton rows for loading state
function renderSkeletonRows(cols, rows) {
    let html = '';
    for (let r = 0; r < rows; r++) {
        html += '<tr class="skeleton-row">';
        for (let c = 0; c < cols; c++) {
            html += '<td>&nbsp;</td>';
        }
        html += '</tr>';
    }
    return html;
}

// XSS protection
function escapeHtml(text) {
    if (!text) return '';
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return String(text).replace(/[&<>"']/g, m => map[m]);
}

function renderRevenueChart(transactions) {
    const ctx = document.getElementById('revenueChart');
    if (!ctx) return;

    if (revenueChartInstance) {
        revenueChartInstance.destroy();
    }

    // Group by year
    const yearData = {};
    for (let y = 2020; y <= 2024; y++) {
        yearData[y] = { income: 0, expense: 0 };
    }

    transactions.forEach(t => {
        const year = new Date(t.date).getFullYear();
        if (yearData[year]) {
            if (t.type === 'pemasukan') yearData[year].income += t.amount;
            else yearData[year].expense += t.amount;
        }
    });

    const labels = Object.keys(yearData);
    const incomeData = labels.map(y => yearData[y].income / 1000000);
    const expenseData = labels.map(y => yearData[y].expense / 1000000);

    revenueChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Revenue',
                    data: incomeData,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    fill: true,
                    tension: 0.4,
                    pointRadius: 4,
                    pointBackgroundColor: '#10b981',
                    borderWidth: 2
                },
                {
                    label: 'Expense',
                    data: expenseData,
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.05)',
                    fill: true,
                    tension: 0.4,
                    pointRadius: 4,
                    pointBackgroundColor: '#ef4444',
                    borderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => `${ctx.dataset.label}: Rp ${ctx.parsed.y.toFixed(1)}M`
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(0,0,0,0.04)' },
                    ticks: { callback: v => `${v}M` }
                },
                x: { grid: { display: false } }
            }
        }
    });
}

// ============================================
// TRANSACTIONS
// ============================================
async function loadTransactions() {
    // Show skeleton loading
    const tbody = document.getElementById('transactionsTableBody');
    if (tbody) tbody.innerHTML = renderSkeletonRows(6, 4);

    try {
        const { data, error } = await supabaseClient
            .from('transactions')
            .select('*')
            .order('date', { ascending: false });

        if (error) throw error;
        trxState.data = data || [];
        trxState.filtered = [...trxState.data];
        trxState.page = 1;
        renderTransactions();
        updateTransactionSummary();
    } catch (err) {
        console.error('Load transactions error:', err);
        showToast('Gagal memuat transaksi. Periksa koneksi internet.', 'error');
        if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i><p>Gagal memuat data. <a href="javascript:void(0)" onclick="loadTransactions()" style="color:var(--green-primary);font-weight:600;">Coba lagi</a></p></td></tr>`;
    }
}

function renderTransactions() {
    const { filtered, page, perPage } = trxState;
    const start = (page - 1) * perPage;
    const end = start + perPage;
    const pageData = filtered.slice(start, end);

    const tbody = document.getElementById('transactionsTableBody');
    if (pageData.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><i class="fas fa-inbox"></i><p>Belum ada data transaksi</p></td></tr>`;
    } else {
        tbody.innerHTML = pageData.map(t => `
            <tr>
                <td class="cell-id">${escapeHtml(t.transaction_id)}</td>
                <td class="cell-date">${formatDate(t.date)}</td>
                <td>
                    <div class="cell-desc">${escapeHtml(t.description)}</div>
                    ${t.detail ? `<div class="cell-desc-sub">${escapeHtml(t.detail)}</div>` : ''}
                </td>
                <td><span class="badge ${getCategoryBadgeClass(t.category)}">${escapeHtml(t.category).toUpperCase()}</span></td>
                <td class="cell-amount ${t.type === 'pemasukan' ? 'income' : 'expense'}">
                    ${t.type === 'pemasukan' ? '+' : '-'}${formatCurrency(t.amount)}
                </td>
                <td class="cell-actions">
                    <button class="action-btn action-edit" onclick="editTransaction(${t.id})">Edit</button>
                    <button class="action-btn action-delete" onclick="deleteTransaction(${t.id})">Hapus</button>
                </td>
            </tr>
        `).join('');
    }

    // Pagination info
    document.getElementById('trxPaginationInfo').textContent =
        `Showing ${filtered.length > 0 ? start + 1 : 0} to ${Math.min(end, filtered.length)} of ${filtered.length} transactions`;

    // Pagination buttons
    renderPagination('trxPagination', filtered.length, perPage, page, (p) => {
        trxState.page = p;
        renderTransactions();
    });
}

function updateTransactionSummary() {
    const trx = trxState.data;
    const totalIncome = trx.filter(t => t.type === 'pemasukan').reduce((s, t) => s + t.amount, 0);
    const totalExpense = trx.filter(t => t.type === 'pengeluaran').reduce((s, t) => s + t.amount, 0);
    document.getElementById('trxTotalIncome').textContent = formatCurrency(totalIncome);
    document.getElementById('trxTotalExpense').textContent = formatCurrency(totalExpense);
    document.getElementById('trxBalance').textContent = formatCurrency(totalIncome - totalExpense);
}

// Pagination renderer
function renderPagination(containerId, total, perPage, currentPage, onPageChange) {
    const container = document.getElementById(containerId);
    const totalPages = Math.ceil(total / perPage);
    if (totalPages <= 1) { container.innerHTML = ''; return; }

    let html = `<button ${currentPage <= 1 ? 'disabled' : ''} onclick="return false;">‹</button>`;
    for (let i = 1; i <= Math.min(totalPages, 5); i++) {
        html += `<button class="${i === currentPage ? 'active' : ''}" onclick="return false;">${i}</button>`;
    }
    html += `<button ${currentPage >= totalPages ? 'disabled' : ''} onclick="return false;">›</button>`;

    container.innerHTML = html;

    // Add event listeners
    const buttons = container.querySelectorAll('button');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.disabled) return;
            const text = btn.textContent;
            if (text === '‹') onPageChange(currentPage - 1);
            else if (text === '›') onPageChange(currentPage + 1);
            else onPageChange(parseInt(text));
        });
    });
}

// Add Transaction
window.editTransaction = async function (id) {
    const trx = trxState.data.find(t => t.id === id);
    if (!trx) return;

    document.getElementById('trxModalTitle').textContent = 'Edit Transaksi';
    document.getElementById('trxEditId').value = id;
    document.getElementById('trxDate').value = trx.date;
    document.getElementById('trxDescription').value = trx.description;
    document.getElementById('trxCategory').value = trx.category;
    document.getElementById('trxType').value = trx.type;
    document.getElementById('trxAmount').value = trx.amount;
    document.getElementById('trxSubmitBtn').textContent = 'Update Transaksi';

    document.getElementById('transactionModal').style.display = 'flex';
};

window.deleteTransaction = async function (id) {
    if (!confirm('Yakin ingin menghapus transaksi ini?')) return;

    try {
        const { error } = await supabaseClient.from('transactions').delete().eq('id', id);
        if (error) throw error;
        showToast('Transaksi berhasil dihapus');
        loadTransactions();
        loadDashboard();
    } catch (err) {
        showToast('Gagal menghapus: ' + err.message, 'error');
    }
};

// ============================================
// INVENTORY
// ============================================
async function loadInventory() {
    const tbody = document.getElementById('inventoryTableBody');
    if (tbody) tbody.innerHTML = renderSkeletonRows(6, 4);

    try {
        const { data, error } = await supabaseClient
            .from('books')
            .select('*')
            .order('code', { ascending: true });

        if (error) throw error;
        invState.data = data || [];
        invState.filtered = [...invState.data];
        invState.page = 1;
        renderInventory();
        updateInventoryStats();
    } catch (err) {
        console.error('Load inventory error:', err);
        showToast('Gagal memuat inventory. Periksa koneksi internet.', 'error');
        if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i><p>Gagal memuat data. <a href="javascript:void(0)" onclick="loadInventory()" style="color:var(--green-primary);font-weight:600;">Coba lagi</a></p></td></tr>`;
    }
}

function renderInventory() {
    const { filtered, page, perPage } = invState;
    const start = (page - 1) * perPage;
    const end = start + perPage;
    const pageData = filtered.slice(start, end);

    const tbody = document.getElementById('inventoryTableBody');
    if (pageData.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><i class="fas fa-box-open"></i><p>Belum ada data buku</p></td></tr>`;
    } else {
        tbody.innerHTML = pageData.map(b => {
            const stockClass = b.stock <= b.min_stock ? 'stock-low' : b.stock > 50 ? 'stock-high' : 'stock-normal';
            return `
                <tr>
                    <td class="cell-id">${escapeHtml(b.code)}</td>
                    <td>
                        <div class="cell-desc">${escapeHtml(b.title)}</div>
                        <div class="cell-desc-sub">${b.isbn ? 'ISBN: ' + escapeHtml(b.isbn) : ''}</div>
                    </td>
                    <td>${escapeHtml(b.category)}</td>
                    <td><span class="stock-badge ${stockClass}">${b.stock}</span></td>
                    <td>${formatCurrency(b.price)}</td>
                    <td class="cell-actions">
                        <button class="action-btn action-edit" onclick="editBook(${b.id})">EDIT</button>
                        <button class="action-btn action-delete" onclick="deleteBook(${b.id})">HAPUS</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    document.getElementById('invPaginationInfo').textContent =
        `Showing ${filtered.length > 0 ? start + 1 : 0} of ${filtered.length} entries`;

    renderPagination('invPagination', filtered.length, perPage, page, (p) => {
        invState.page = p;
        renderInventory();
    });
}

function updateInventoryStats() {
    const books = invState.data;
    const totalBooks = books.length;
    const totalStock = books.reduce((s, b) => s + b.stock, 0);
    const lowStock = books.filter(b => b.stock <= b.min_stock).length;

    document.getElementById('invTotalBooks').textContent = totalBooks.toLocaleString();
    document.getElementById('invTotalStock').textContent = totalStock.toLocaleString();
    document.getElementById('invLowStock').textContent = lowStock;
}

window.editBook = async function (id) {
    const book = invState.data.find(b => b.id === id);
    if (!book) return;

    document.getElementById('bookModalTitle').textContent = 'Edit Buku';
    document.getElementById('bookEditId').value = id;
    document.getElementById('bookIsbn').value = book.isbn || '';
    document.getElementById('bookTitle').value = book.title;
    document.getElementById('bookCategory').value = book.category;
    document.getElementById('bookStock').value = book.stock;
    document.getElementById('bookMinStock').value = book.min_stock;
    document.getElementById('bookPrice').value = book.price;
    document.getElementById('bookSubmitBtn').textContent = 'Update Buku';

    document.getElementById('bookModal').style.display = 'flex';
};

window.deleteBook = async function (id) {
    if (!confirm('Yakin ingin menghapus buku ini?')) return;

    try {
        const { error } = await supabaseClient.from('books').delete().eq('id', id);
        if (error) throw error;
        showToast('Buku berhasil dihapus');
        loadInventory();
    } catch (err) {
        showToast('Gagal menghapus: ' + err.message, 'error');
    }
};

// ============================================
// STAFF PRESENCE
// ============================================
async function loadStaffPresence() {
    const tbody = document.getElementById('attendanceTableBody');
    if (tbody) tbody.innerHTML = renderSkeletonRows(6, 4);

    try {
        const { data: staffData, error: staffError } = await supabaseClient.from('staff').select('*').order('name');
        if (staffError) throw staffError;

        const { data: attData, error: attError } = await supabaseClient
            .from('attendance')
            .select('*, staff(name, initials)')
            .order('date', { ascending: false });
        if (attError) throw attError;

        staffState.data = staffData || [];
        staffState.attendance = attData || [];
        staffState.filtered = [...staffState.attendance];
        staffState.page = 1;

        // Populate staff dropdown for modal
        const staffSelect = document.getElementById('attStaffId');
        if (staffSelect) {
            staffSelect.innerHTML = '<option value="">Pilih Staff</option>' +
                staffState.data.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
        }

        // Set default date filter to latest attendance date
        const dateFilter = document.getElementById('staffDateFilter');
        if (dateFilter && staffState.attendance.length > 0) {
            dateFilter.value = staffState.attendance[0].date;
        }

        renderAttendance();
        updateAttendanceStats();
    } catch (err) {
        console.error('Load staff error:', err);
        showToast('Gagal memuat data staf. Periksa koneksi internet.', 'error');
        if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i><p>Gagal memuat data. <a href="javascript:void(0)" onclick="loadStaffPresence()" style="color:var(--green-primary);font-weight:600;">Coba lagi</a></p></td></tr>`;
    }
}

function renderAttendance() {
    const { filtered, page, perPage } = staffState;
    const start = (page - 1) * perPage;
    const end = start + perPage;
    const pageData = filtered.slice(start, end);

    const tbody = document.getElementById('attendanceTableBody');
    const colors = ['bg-1', 'bg-2', 'bg-3', 'bg-4', 'bg-5'];

    if (pageData.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><i class="fas fa-clipboard-list"></i><p>Belum ada data absensi</p></td></tr>`;
    } else {
        tbody.innerHTML = pageData.map((a, i) => `
            <tr>
                <td>
                    <div style="display:flex;align-items:center;">
                        ${escapeHtml(a.staff?.name || 'Unknown')}
                    </div>
                </td>
                <td class="cell-date">${formatDateShort(a.date)}</td>
                <td>${a.check_in ? escapeHtml(a.check_in) : '<span class="text-red">--</span>'}</td>
                <td>${a.check_out ? escapeHtml(a.check_out) : '<span class="text-red">--</span>'}</td>
                <td><span class="status-badge status-${escapeHtml(a.status.toLowerCase())}">${escapeHtml(a.status)}</span></td>
                <td><button class="action-btn action-edit" onclick="editAttendance(${a.id})">Edit</button></td>
            </tr>
        `).join('');
    }

    document.getElementById('staffPaginationInfo').textContent =
        `Menampilkan ${filtered.length > 0 ? start + 1 : 0} dari ${filtered.length} entri data`;

    renderPagination('staffPagination', filtered.length, perPage, page, (p) => {
        staffState.page = p;
        renderAttendance();
    });
}

function updateAttendanceStats() {
    const totalStaff = staffState.data.length;
    const dateFilter = document.getElementById('staffDateFilter')?.value;
    let dayAttendance = staffState.attendance;

    if (dateFilter) {
        dayAttendance = staffState.attendance.filter(a => a.date === dateFilter);
    }

    const present = dayAttendance.filter(a => a.status === 'Hadir').length;
    const absent = dayAttendance.filter(a => a.status !== 'Hadir').length;

    document.getElementById('staffTotal').textContent = totalStaff;
    document.getElementById('staffPresent').textContent = present;
    document.getElementById('staffAbsent').textContent = absent;
}

window.editAttendance = async function (id) {
    const att = staffState.attendance.find(a => a.id === id);
    if (!att) return;

    document.getElementById('attendanceModalTitle').textContent = 'Edit Kehadiran';
    document.getElementById('attEditId').value = id;
    document.getElementById('attStaffId').value = att.staff_id;
    document.getElementById('attDate').value = att.date;
    document.getElementById('attCheckIn').value = att.check_in || '';
    document.getElementById('attCheckOut').value = att.check_out || '';
    document.getElementById('attStatus').value = att.status;

    document.getElementById('attendanceModal').style.display = 'flex';
};

// ============================================
// REPORTS
// ============================================
let revExpChartInstance = null;

async function loadReports() {
    try {
        const { data: transactions } = await supabaseClient
            .from('transactions').select('*').order('date', { ascending: false });

        const { data: attData } = await supabaseClient
            .from('attendance').select('*');

        const trx = transactions || [];
        const att = attData || [];

        // Calculate stats
        const totalIncome = trx.filter(t => t.type === 'pemasukan').reduce((s, t) => s + t.amount, 0);
        const totalExpense = trx.filter(t => t.type === 'pengeluaran').reduce((s, t) => s + t.amount, 0);
        const netProfit = totalIncome - totalExpense;

        document.getElementById('reportNetProfit').textContent = Math.abs(netProfit).toLocaleString('id-ID');

        const growth = totalExpense > 0 ? ((totalIncome - totalExpense) / totalExpense * 100).toFixed(1) : 0;
        document.getElementById('reportGrowth').textContent = Math.min(parseFloat(growth), 100).toFixed(1);
        document.getElementById('reportGrowthBar').style.width = Math.min(Math.abs(growth), 100) + '%';

        // Attendance rate
        const totalAtt = att.length;
        const presentAtt = att.filter(a => a.status === 'Hadir').length;
        const attRate = totalAtt > 0 ? ((presentAtt / totalAtt) * 100).toFixed(1) : 0;
        document.getElementById('reportAttendance').textContent = attRate;

        // Period date
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        document.getElementById('reportPeriodDate').textContent =
            `${firstDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${firstDay.getFullYear()} - ${lastDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${lastDay.getFullYear()}`;

        // Revenue vs Expense Chart
        renderRevenueExpenseChart(trx);

        // Category Breakdown
        renderCategoryBreakdown(trx);

        // Recent Activity
        renderRecentActivity(trx.slice(0, 3));

    } catch (err) {
        console.error('Load reports error:', err);
        showToast('Gagal memuat laporan', 'error');
    }
}

function renderRevenueExpenseChart(transactions) {
    const ctx = document.getElementById('revenueExpenseChart');
    if (!ctx) return;

    if (revExpChartInstance) revExpChartInstance.destroy();

    // Group by week
    const weekData = { W1: { r: 0, e: 0 }, W2: { r: 0, e: 0 }, W3: { r: 0, e: 0 }, W4: { r: 0, e: 0 }, W5: { r: 0, e: 0 } };

    transactions.forEach(t => {
        const day = new Date(t.date).getDate();
        const week = day <= 7 ? 'W1' : day <= 14 ? 'W2' : day <= 21 ? 'W3' : day <= 28 ? 'W4' : 'W5';
        if (t.type === 'pemasukan') weekData[week].r += t.amount / 1000000;
        else weekData[week].e += t.amount / 1000000;
    });

    revExpChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['W1', 'W2', 'W3', 'W4', 'W5'],
            datasets: [
                {
                    label: 'Revenue',
                    data: Object.values(weekData).map(w => w.r),
                    backgroundColor: '#10b981',
                    borderRadius: 4,
                    barPercentage: 0.6
                },
                {
                    label: 'Expense',
                    data: Object.values(weekData).map(w => w.e),
                    backgroundColor: '#ef4444',
                    borderRadius: 4,
                    barPercentage: 0.6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => `${ctx.dataset.label}: Rp ${ctx.parsed.y.toFixed(1)}M`
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(0,0,0,0.04)' },
                    ticks: { callback: v => `${v}M` }
                },
                x: { grid: { display: false } }
            }
        }
    });
}

function renderCategoryBreakdown(transactions) {
    const catData = {};
    const colors = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#06b6d4', '#ef4444'];

    transactions.filter(t => t.type === 'pemasukan').forEach(t => {
        const cat = t.category;
        catData[cat] = (catData[cat] || 0) + t.amount;
    });

    const container = document.getElementById('categoryBreakdown');
    const entries = Object.entries(catData).sort((a, b) => b[1] - a[1]);
    const maxVal = entries.length > 0 ? entries[0][1] : 1;

    container.innerHTML = entries.slice(0, 4).map(([cat, amount], i) => `
        <div class="category-item">
            <div style="flex:1;min-width:0;">
                <div class="category-name">${cat}</div>
                <div class="category-bar" style="width: ${(amount / maxVal * 100).toFixed(0)}%; background: ${colors[i % colors.length]};"></div>
            </div>
            <span class="category-amount">${formatCurrency(amount)}</span>
        </div>
    `).join('');

    const totalSales = Object.values(catData).reduce((s, v) => s + v, 0);
    document.getElementById('reportTotalSales').textContent = formatCurrency(totalSales);
}

function renderRecentActivity(transactions) {
    const tbody = document.getElementById('reportActivityTable');
    tbody.innerHTML = transactions.map(t => `
        <tr>
            <td class="cell-date">${formatDate(t.date)}</td>
            <td class="cell-desc">${escapeHtml(t.description)}</td>
            <td><span class="badge ${getCategoryBadgeClass(t.category)}">${escapeHtml(t.category).toUpperCase()}</span></td>
            <td class="cell-amount ${t.type === 'pemasukan' ? 'income' : 'expense'}">
                ${t.type === 'pemasukan' ? '+' : '-'} ${formatCurrency(t.amount)}
            </td>
            <td><span class="badge ${getStatusBadgeClass(t.status)}">${escapeHtml((t.status || 'completed')).toUpperCase()}</span></td>
        </tr>
    `).join('');
}

// ============================================
// MODALS INITIALIZATION
// ============================================
function initModals() {
    // Transaction Modal
    document.getElementById('addTransactionBtn')?.addEventListener('click', () => {
        document.getElementById('trxModalTitle').textContent = 'Tambah Transaksi Baru';
        document.getElementById('transactionForm').reset();
        document.getElementById('trxEditId').value = '';
        document.getElementById('trxDate').value = new Date().toISOString().split('T')[0];
        document.getElementById('trxSubmitBtn').textContent = 'Simpan Transaksi';
        document.getElementById('transactionModal').style.display = 'flex';
    });

    document.getElementById('closeTransactionModal')?.addEventListener('click', () => {
        document.getElementById('transactionModal').style.display = 'none';
    });

    document.getElementById('trxCancelBtn')?.addEventListener('click', () => {
        document.getElementById('transactionModal').style.display = 'none';
    });

    document.getElementById('transactionForm')?.addEventListener('submit', handleTransactionSubmit);

    // Book Modal
    document.getElementById('addBookBtn')?.addEventListener('click', () => {
        document.getElementById('bookModalTitle').textContent = 'Tambah Koleksi Buku';
        document.getElementById('bookForm').reset();
        document.getElementById('bookEditId').value = '';
        document.getElementById('bookSubmitBtn').textContent = 'Simpan Buku';
        document.getElementById('bookModal').style.display = 'flex';
    });

    document.getElementById('closeBookModal')?.addEventListener('click', () => {
        document.getElementById('bookModal').style.display = 'none';
    });

    document.getElementById('bookCancelBtn')?.addEventListener('click', () => {
        document.getElementById('bookModal').style.display = 'none';
    });

    document.getElementById('bookForm')?.addEventListener('submit', handleBookSubmit);

    // Attendance Modal
    document.getElementById('closeAttendanceModal')?.addEventListener('click', () => {
        document.getElementById('attendanceModal').style.display = 'none';
    });

    document.getElementById('attCancelBtn')?.addEventListener('click', () => {
        document.getElementById('attendanceModal').style.display = 'none';
    });

    document.getElementById('attendanceForm')?.addEventListener('submit', handleAttendanceSubmit);

    // Print Report Modal
    document.getElementById('printAttendanceBtn')?.addEventListener('click', () => {
        document.getElementById('printReportModal').style.display = 'flex';
    });

    document.getElementById('closePrintReportModal')?.addEventListener('click', () => {
        document.getElementById('printReportModal').style.display = 'none';
    });

    document.getElementById('printCancelBtn')?.addEventListener('click', () => {
        document.getElementById('printReportModal').style.display = 'none';
    });

    document.getElementById('printReportForm')?.addEventListener('submit', handlePrintReport);

    // Export Modal
    document.getElementById('exportPdfBtn')?.addEventListener('click', () => {
        document.getElementById('exportModal').style.display = 'flex';
        document.querySelector('input[name="exportFormat"][value="pdf"]').checked = true;
        updateFormatOptions();
    });

    document.getElementById('exportExcelBtn')?.addEventListener('click', () => {
        document.getElementById('exportModal').style.display = 'flex';
        document.querySelector('input[name="exportFormat"][value="excel"]').checked = true;
        updateFormatOptions();
    });

    // Export Data button in sidebar
    const exportDataBtn = document.querySelector('.sidebar-support-btn');
    // Not connecting this to export since it's the SUPPORT button

    document.getElementById('closeExportModal')?.addEventListener('click', () => {
        document.getElementById('exportModal').style.display = 'none';
    });

    document.getElementById('exportCancelBtn')?.addEventListener('click', () => {
        document.getElementById('exportModal').style.display = 'none';
    });

    document.getElementById('exportForm')?.addEventListener('submit', handleExportSubmit);

    // View All Transactions Modal
    document.getElementById('closeViewAllTrxModal')?.addEventListener('click', () => {
        document.getElementById('viewAllTrxModal').style.display = 'none';
    });

    document.getElementById('viewAllTrxFilterBtn')?.addEventListener('click', filterViewAllTransactions);

    // Format options toggle
    document.querySelectorAll('.format-option').forEach(opt => {
        opt.addEventListener('click', () => {
            const group = opt.closest('.format-options');
            group.querySelectorAll('.format-option').forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
        });
    });

    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.style.display = 'none';
        });
    });

    // Period tabs
    document.querySelectorAll('.period-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.period-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            // Reload reports with period filter
            loadReports();
        });
    });
}

function updateFormatOptions() {
    document.querySelectorAll('.format-option').forEach(opt => {
        const radio = opt.querySelector('input[type="radio"]');
        if (radio.checked) opt.classList.add('active');
        else opt.classList.remove('active');
    });
}

// ============================================
// FORM HANDLERS
// ============================================
async function handleTransactionSubmit(e) {
    e.preventDefault();
    const editId = document.getElementById('trxEditId').value;
    const date = document.getElementById('trxDate').value;
    const description = document.getElementById('trxDescription').value.trim();
    const category = document.getElementById('trxCategory').value;
    const type = document.getElementById('trxType').value;
    const amount = parseInt(document.getElementById('trxAmount').value);

    const payload = {
        date, description, category, type, amount,
        updated_at: new Date().toISOString()
    };

    try {
        if (editId) {
            const { error } = await supabaseClient.from('transactions').update(payload).eq('id', parseInt(editId));
            if (error) throw error;
            showToast('Transaksi berhasil diupdate');
        } else {
            payload.transaction_id = generateTrxId();
            payload.created_by = currentUser?.id || null;
            const { error } = await supabaseClient.from('transactions').insert(payload);
            if (error) throw error;
            showToast('Transaksi berhasil ditambahkan');
        }

        document.getElementById('transactionModal').style.display = 'none';
        loadTransactions();
        loadDashboard();
    } catch (err) {
        showToast('Gagal menyimpan: ' + err.message, 'error');
    }
}

async function handleBookSubmit(e) {
    e.preventDefault();
    const editId = document.getElementById('bookEditId').value;
    const isbn = document.getElementById('bookIsbn').value.trim();
    const title = document.getElementById('bookTitle').value.trim();
    const category = document.getElementById('bookCategory').value;
    const stock = parseInt(document.getElementById('bookStock').value);
    const min_stock = parseInt(document.getElementById('bookMinStock').value);
    const price = parseInt(document.getElementById('bookPrice').value);

    const payload = {
        isbn, title, category, stock, min_stock, price,
        updated_at: new Date().toISOString()
    };

    try {
        if (editId) {
            const { error } = await supabaseClient.from('books').update(payload).eq('id', parseInt(editId));
            if (error) throw error;
            showToast('Buku berhasil diupdate');
        } else {
            payload.code = generateBookCode();
            const { error } = await supabaseClient.from('books').insert(payload);
            if (error) throw error;
            showToast('Buku berhasil ditambahkan');
        }

        document.getElementById('bookModal').style.display = 'none';
        loadInventory();
    } catch (err) {
        showToast('Gagal menyimpan: ' + err.message, 'error');
    }
}

async function handleAttendanceSubmit(e) {
    e.preventDefault();
    const editId = document.getElementById('attEditId').value;
    const staff_id = parseInt(document.getElementById('attStaffId').value);
    const date = document.getElementById('attDate').value;
    const check_in = document.getElementById('attCheckIn').value || null;
    const check_out = document.getElementById('attCheckOut').value || null;
    const status = document.getElementById('attStatus').value;

    const payload = { staff_id, date, check_in, check_out, status };

    try {
        if (editId) {
            const { error } = await supabaseClient.from('attendance').update(payload).eq('id', parseInt(editId));
            if (error) throw error;
            showToast('Kehadiran berhasil diupdate');
        } else {
            const { error } = await supabaseClient.from('attendance').insert(payload);
            if (error) throw error;
            showToast('Kehadiran berhasil ditambahkan');
        }

        document.getElementById('attendanceModal').style.display = 'none';
        loadStaffPresence();
    } catch (err) {
        showToast('Gagal menyimpan: ' + err.message, 'error');
    }
}

async function handlePrintReport(e) {
    e.preventDefault();
    const format = document.querySelector('input[name="printFormat"]:checked').value;

    try {
        // Generate report data
        const { data: attData } = await supabaseClient
            .from('attendance')
            .select('*, staff(name, initials)')
            .order('date', { ascending: false });

        const reportData = attData || [];

        if (format === 'pdf') {
            generateAttendancePDF(reportData);
        } else {
            generateAttendanceCSV(reportData);
        }

        document.getElementById('printReportModal').style.display = 'none';
        showToast('Laporan berhasil diunduh');
    } catch (err) {
        showToast('Gagal generate laporan: ' + err.message, 'error');
    }
}

async function handleExportSubmit(e) {
    e.preventDefault();
    const format = document.querySelector('input[name="exportFormat"]:checked').value;
    const checkboxes = document.querySelectorAll('#exportForm .checkbox-group input[type="checkbox"]');
    const selectedData = Array.from(checkboxes).filter(c => c.checked).map(c => c.value);

    try {
        const { data: trx } = await supabaseClient.from('transactions').select('*').order('date', { ascending: false });

        if (format === 'pdf') {
            generateFinancialPDF(trx || [], selectedData);
        } else {
            generateFinancialCSV(trx || [], selectedData);
        }

        document.getElementById('exportModal').style.display = 'none';
        showToast('Laporan berhasil diunduh');
    } catch (err) {
        showToast('Gagal export: ' + err.message, 'error');
    }
}

// ============================================
// EXPORT GENERATORS
// ============================================
function generateAttendancePDF(data) {
    let content = 'LAPORAN ABSENSI KARYAWAN - KURNIA BUKU POLMAN\n';
    content += '='.repeat(60) + '\n\n';
    content += `Tanggal Cetak: ${new Date().toLocaleDateString('id-ID')}\n\n`;
    content += 'Nama Staf\t\tTanggal\t\tJam Masuk\tJam Keluar\tStatus\n';
    content += '-'.repeat(80) + '\n';

    data.forEach(a => {
        content += `${a.staff?.name || '-'}\t\t${a.date}\t\t${a.check_in || '--'}\t\t${a.check_out || '--'}\t\t${a.status}\n`;
    });

    downloadFile(content, 'laporan_absensi.txt', 'text/plain');
}

function generateAttendanceCSV(data) {
    let csv = 'Nama Staf,Tanggal,Jam Masuk,Jam Keluar,Status\n';
    data.forEach(a => {
        csv += `"${a.staff?.name || '-'}","${a.date}","${a.check_in || '--'}","${a.check_out || '--'}","${a.status}"\n`;
    });
    downloadFile(csv, 'laporan_absensi.csv', 'text/csv');
}

function generateFinancialPDF(transactions, sections) {
    let content = 'LAPORAN OPERASIONAL & KEUANGAN - KURNIA BUKU POLMAN\n';
    content += '='.repeat(60) + '\n\n';
    content += `Tanggal Cetak: ${new Date().toLocaleDateString('id-ID')}\n\n`;

    if (sections.includes('financial')) {
        const totalIncome = transactions.filter(t => t.type === 'pemasukan').reduce((s, t) => s + t.amount, 0);
        const totalExpense = transactions.filter(t => t.type === 'pengeluaran').reduce((s, t) => s + t.amount, 0);
        content += 'RINGKASAN FINANSIAL\n';
        content += '-'.repeat(40) + '\n';
        content += `Total Pemasukan:  ${formatCurrency(totalIncome)}\n`;
        content += `Total Pengeluaran: ${formatCurrency(totalExpense)}\n`;
        content += `Saldo Bersih:     ${formatCurrency(totalIncome - totalExpense)}\n\n`;
    }

    if (sections.includes('transactions')) {
        content += 'DETAIL TRANSAKSI\n';
        content += '-'.repeat(40) + '\n';
        transactions.forEach(t => {
            content += `${t.transaction_id}\t${t.date}\t${t.description}\t${t.type === 'pemasukan' ? '+' : '-'}${formatCurrency(t.amount)}\n`;
        });
    }

    downloadFile(content, 'laporan_keuangan.txt', 'text/plain');
}

function generateFinancialCSV(transactions, sections) {
    let csv = 'ID,Tanggal,Deskripsi,Kategori,Tipe,Jumlah,Status\n';
    transactions.forEach(t => {
        csv += `"${t.transaction_id}","${t.date}","${t.description}","${t.category}","${t.type}","${t.amount}","${t.status}"\n`;
    });
    downloadFile(csv, 'laporan_keuangan.csv', 'text/csv');
}

function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

// ============================================
// FILTERS
// ============================================
// Debounce helper for performance
function debounce(fn, delay = 300) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}

function initFilters() {
    // Transaction filters (debounced text inputs)
    document.getElementById('trxSearchInput')?.addEventListener('input', debounce(filterTransactions, 250));
    document.getElementById('trxCategoryFilter')?.addEventListener('change', filterTransactions);
    document.getElementById('trxDateFilter')?.addEventListener('change', filterTransactions);
    document.getElementById('trxFilterBtn')?.addEventListener('click', filterTransactions);

    // Inventory filters
    document.getElementById('invSearchInput')?.addEventListener('input', debounce(filterInventory, 250));
    document.getElementById('invCategoryFilter')?.addEventListener('change', filterInventory);
    document.getElementById('invStatusFilter')?.addEventListener('change', filterInventory);

    // Attendance filters
    document.getElementById('staffSearchInput')?.addEventListener('input', debounce(filterAttendance, 250));
    document.getElementById('staffDateFilter')?.addEventListener('change', filterAttendance);
    document.getElementById('staffFilterBtn')?.addEventListener('click', filterAttendance);

    // View All Transactions search
    document.getElementById('viewAllTrxSearch')?.addEventListener('input', debounce(filterViewAllTransactions, 250));
}

function filterTransactions() {
    const search = document.getElementById('trxSearchInput')?.value.toLowerCase() || '';
    const category = document.getElementById('trxCategoryFilter')?.value || '';
    const date = document.getElementById('trxDateFilter')?.value || '';

    trxState.filtered = trxState.data.filter(t => {
        const matchSearch = !search || t.transaction_id.toLowerCase().includes(search) ||
            t.description.toLowerCase().includes(search);
        const matchCategory = !category || t.category === category;
        const matchDate = !date || t.date === date;
        return matchSearch && matchCategory && matchDate;
    });

    trxState.page = 1;
    renderTransactions();
}

function filterInventory() {
    const search = document.getElementById('invSearchInput')?.value.toLowerCase() || '';
    const category = document.getElementById('invCategoryFilter')?.value || '';
    const status = document.getElementById('invStatusFilter')?.value || '';

    invState.filtered = invState.data.filter(b => {
        const matchSearch = !search || b.title.toLowerCase().includes(search) ||
            (b.isbn && b.isbn.toLowerCase().includes(search)) ||
            b.code.toLowerCase().includes(search);
        const matchCategory = !category || b.category === category;
        const matchStatus = !status ||
            (status === 'low' && b.stock <= b.min_stock) ||
            (status === 'normal' && b.stock > b.min_stock);
        return matchSearch && matchCategory && matchStatus;
    });

    invState.page = 1;
    renderInventory();
}

function filterAttendance() {
    const search = document.getElementById('staffSearchInput')?.value.toLowerCase() || '';
    const date = document.getElementById('staffDateFilter')?.value || '';

    staffState.filtered = staffState.attendance.filter(a => {
        const matchSearch = !search || (a.staff?.name || '').toLowerCase().includes(search);
        const matchDate = !date || a.date === date;
        return matchSearch && matchDate;
    });

    staffState.page = 1;
    renderAttendance();
    updateAttendanceStats();
}

// ============================================
// VIEW ALL TRANSACTIONS MODAL
// ============================================
async function openViewAllTransactionsModal() {
    try {
        const { data } = await supabaseClient
            .from('transactions')
            .select('*')
            .order('date', { ascending: false });

        viewAllState.data = data || [];
        viewAllState.filtered = [...viewAllState.data];
        viewAllState.page = 1;

        renderViewAllTransactions();
        document.getElementById('viewAllTrxModal').style.display = 'flex';
    } catch (err) {
        showToast('Gagal memuat transaksi', 'error');
    }
}

function renderViewAllTransactions() {
    const { filtered, page, perPage } = viewAllState;
    const start = (page - 1) * perPage;
    const end = start + perPage;
    const pageData = filtered.slice(start, end);
    const totalPages = Math.ceil(filtered.length / perPage);

    document.getElementById('viewAllTrxCount').textContent = filtered.length.toLocaleString();

    const totalAmount = filtered.filter(t => t.type === 'pemasukan').reduce((s, t) => s + t.amount, 0);
    document.getElementById('viewAllTrxTotal').textContent = formatCurrency(totalAmount);

    const tbody = document.getElementById('viewAllTrxBody');
    tbody.innerHTML = pageData.map(t => `
        <tr>
            <td class="cell-id">#${escapeHtml(t.transaction_id)}</td>
            <td class="cell-date">${formatDate(t.date)}</td>
            <td class="cell-desc">${escapeHtml(t.description)}</td>
            <td><span class="badge ${getCategoryBadgeClass(t.category)}">${escapeHtml(t.category).toUpperCase()}</span></td>
            <td class="cell-amount ${t.type === 'pemasukan' ? 'income' : 'expense'}">
                ${t.type === 'pemasukan' ? '+' : '-'} ${formatCurrency(t.amount)}
            </td>
        </tr>
    `).join('');

    document.getElementById('viewAllPagInfo').textContent = `Page ${page} of ${totalPages || 1}`;

    renderPagination('viewAllPagination', filtered.length, perPage, page, (p) => {
        viewAllState.page = p;
        renderViewAllTransactions();
    });
}

function filterViewAllTransactions() {
    const search = document.getElementById('viewAllTrxSearch')?.value.toLowerCase() || '';
    const month = document.getElementById('viewAllTrxMonth')?.value || '';

    viewAllState.filtered = viewAllState.data.filter(t => {
        const matchSearch = !search ||
            t.transaction_id.toLowerCase().includes(search) ||
            t.description.toLowerCase().includes(search) ||
            t.category.toLowerCase().includes(search);
        const matchMonth = !month || t.date.startsWith(month);
        return matchSearch && matchMonth;
    });

    viewAllState.page = 1;
    renderViewAllTransactions();
}

// ============================================
// FAQ LOGIC
// ============================================
function initFAQ() {
    const faqItems = document.querySelectorAll('.faq-item');
    
    faqItems.forEach(item => {
        const questionBtn = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        
        questionBtn.addEventListener('click', () => {
            const isActive = item.classList.contains('active');
            
            // Close all other FAQs
            faqItems.forEach(otherItem => {
                otherItem.classList.remove('active');
                const otherAnswer = otherItem.querySelector('.faq-answer');
                if(otherAnswer) otherAnswer.style.maxHeight = null;
            });
            
            // Toggle current FAQ
            if (!isActive) {
                item.classList.add('active');
                answer.style.maxHeight = answer.scrollHeight + "px";
            }
        });
    });
}
