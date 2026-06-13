export const CATEGORY_BADGE_MAP = {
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
  'UTILITY': 'badge-cyan',
};

export const STATUS_BADGE_MAP = {
  'completed': 'badge-dark',
  'paid': 'badge-green',
  'pending': 'badge-amber',
};

export function getCategoryBadgeClass(cat) {
  return CATEGORY_BADGE_MAP[cat] || 'badge-dark';
}

export function getStatusBadgeClass(status) {
  return STATUS_BADGE_MAP[status] || 'badge-dark';
}

export const TRANSACTION_CATEGORIES = [
  'Penjualan Buku', 'Operasional', 'Inventaris', 'Pendapatan',
  'Payroll', 'Software', 'Inventory', 'Sales', 'Utility', 'Lainnya'
];

export const BOOK_CATEGORIES = ['Pendidikan', 'Novel', 'ATK', 'Komik', 'Umum'];

export const ATTENDANCE_STATUSES = ['Hadir', 'Izin', 'Sakit', 'Alfa'];

export const ROLES = ['Manager', 'Admin', 'Kasir', 'Staff'];

export const CHART_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#06b6d4', '#ef4444'];
