import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/Toast';
import { formatCurrency, formatDate } from '../utils/formatters';
import { getCategoryBadgeClass, TRANSACTION_CATEGORIES } from '../utils/constants';
import Pagination from '../components/ui/Pagination';
import TransactionModal from '../components/modals/TransactionModal';

export default function TransactionsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [page, setPage] = useState(1);
  const perPage = 4;
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);
  useEffect(() => { filterData(); }, [search, catFilter, dateFilter, data]);

  async function loadData() {
    setLoading(true);
    try {
      const { data: trx, error } = await supabase.from('transactions').select('*').order('date', { ascending: false });
      if (error) throw error;
      setData(trx || []);
    } catch (err) {
      showToast('Gagal memuat transaksi. Periksa koneksi internet.', 'error');
    } finally {
      setLoading(false);
    }
  }

  function filterData() {
    let result = data;
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(t => t.transaction_id.toLowerCase().includes(s) || t.description.toLowerCase().includes(s));
    }
    if (catFilter) result = result.filter(t => t.category === catFilter);
    if (dateFilter) result = result.filter(t => t.date === dateFilter);
    setFiltered(result);
    setPage(1);
  }

  const totalIncome = data.filter(t => t.type === 'pemasukan').reduce((s, t) => s + t.amount, 0);
  const totalExpense = data.filter(t => t.type === 'pengeluaran').reduce((s, t) => s + t.amount, 0);
  const start = (page - 1) * perPage;
  const pageData = filtered.slice(start, start + perPage);

  const handleEdit = (trx) => { setEditData(trx); setModalOpen(true); };
  const handleAdd = () => { setEditData(null); setModalOpen(true); };

  const handleDelete = async (id) => {
    if (!confirm('Yakin ingin menghapus transaksi ini?')) return;
    try {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) throw error;
      showToast('Transaksi berhasil dihapus');
      loadData();
    } catch (err) {
      showToast('Gagal menghapus: ' + err.message, 'error');
    }
  };

  return (
    <section className="page active" id="page-transactions">
      <div className="page-header">
        <div>
          <span className="page-badge">FINANCIAL RECORDS</span>
          <h1 className="page-title">Data Transaksi Keuangan</h1>
        </div>
        <button className="btn btn-primary" onClick={handleAdd}>
          <i className="fas fa-plus"></i> Tambah Transaksi
        </button>
      </div>

      <div className="stats-row trx-summary">
        <div className="stat-card stat-card-white">
          <span className="stat-label text-green">Total Pemasukan</span>
          <div className="stat-row-inner">
            <span className="stat-value">{formatCurrency(totalIncome)}</span>
            <span className="stat-trend text-green">↗12%</span>
          </div>
        </div>
        <div className="stat-card stat-card-white">
          <span className="stat-label text-red">Total Pengeluaran</span>
          <div className="stat-row-inner">
            <span className="stat-value">{formatCurrency(totalExpense)}</span>
            <span className="stat-trend text-red">↘4%</span>
          </div>
        </div>
        <div className="stat-card stat-card-dark">
          <span className="stat-label">Saldo Bersih</span>
          <div className="stat-row-inner">
            <span className="stat-value text-white">{formatCurrency(totalIncome - totalExpense)}</span>
          </div>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <label className="filter-label">SEARCH IDENTIFIER</label>
          <input type="text" className="form-input" placeholder="ID or Description..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">KATEGORI</label>
          <select className="form-select" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
            <option value="">Semua Kategori</option>
            {TRANSACTION_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">RENTANG TANGGAL</label>
          <input type="date" className="form-input" value={dateFilter} onChange={e => setDateFilter(e.target.value)} />
        </div>
      </div>

      <div className="card">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr><th>ID</th><th>Tanggal</th><th>Deskripsi</th><th>Kategori</th><th>Jumlah</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="skeleton-row">{Array.from({ length: 6 }).map((_, j) => <td key={j}>&nbsp;</td>)}</tr>
                ))
              ) : pageData.length === 0 ? (
                <tr><td colSpan="6" className="empty-state"><i className="fas fa-inbox"></i><p>Belum ada data transaksi</p></td></tr>
              ) : pageData.map(t => (
                <tr key={t.id}>
                  <td className="cell-id">{t.transaction_id}</td>
                  <td className="cell-date">{formatDate(t.date)}</td>
                  <td><div className="cell-desc">{t.description}</div></td>
                  <td><span className={`badge ${getCategoryBadgeClass(t.category)}`}>{t.category.toUpperCase()}</span></td>
                  <td className={`cell-amount ${t.type === 'pemasukan' ? 'income' : 'expense'}`}>
                    {t.type === 'pemasukan' ? '+' : '-'}{formatCurrency(t.amount)}
                  </td>
                  <td className="cell-actions">
                    <button className="action-btn action-edit" onClick={() => handleEdit(t)}>Edit</button>
                    <button className="action-btn action-delete" onClick={() => handleDelete(t.id)}>Hapus</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>Showing {filtered.length > 0 ? start + 1 : 0} to {Math.min(start + perPage, filtered.length)} of {filtered.length} transactions</span>
          <Pagination total={filtered.length} perPage={perPage} currentPage={page} onPageChange={setPage} />
        </div>
      </div>

      <TransactionModal isOpen={modalOpen} onClose={() => setModalOpen(false)} editData={editData} onSaved={loadData} />
    </section>
  );
}
