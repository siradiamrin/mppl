import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/Toast';
import { formatCurrency } from '../utils/formatters';
import { BOOK_CATEGORIES } from '../utils/constants';
import Pagination from '../components/ui/Pagination';
import BookModal from '../components/modals/BookModal';

export default function InventoryPage() {
  const { showToast } = useToast();
  const [data, setData] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [page, setPage] = useState(1);
  const perPage = 4;
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);
  useEffect(() => { filterData(); }, [search, catFilter, statusFilter, data]);

  async function loadData() {
    setLoading(true);
    try {
      const { data: books, error } = await supabase.from('books').select('*').order('code', { ascending: true });
      if (error) throw error;
      setData(books || []);
    } catch (err) {
      showToast('Gagal memuat inventory. Periksa koneksi internet.', 'error');
    } finally {
      setLoading(false);
    }
  }

  function filterData() {
    let result = data;
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(b => b.title.toLowerCase().includes(s) || (b.isbn && b.isbn.toLowerCase().includes(s)) || b.code.toLowerCase().includes(s));
    }
    if (catFilter) result = result.filter(b => b.category === catFilter);
    if (statusFilter) {
      result = result.filter(b => statusFilter === 'low' ? b.stock <= b.min_stock : b.stock > b.min_stock);
    }
    setFiltered(result);
    setPage(1);
  }

  const totalBooks = data.length;
  const totalStock = data.reduce((s, b) => s + b.stock, 0);
  const lowStock = data.filter(b => b.stock <= b.min_stock).length;
  const start = (page - 1) * perPage;
  const pageData = filtered.slice(start, start + perPage);

  const handleDelete = async (id) => {
    if (!confirm('Yakin ingin menghapus buku ini?')) return;
    try {
      const { error } = await supabase.from('books').delete().eq('id', id);
      if (error) throw error;
      showToast('Buku berhasil dihapus');
      loadData();
    } catch (err) {
      showToast('Gagal menghapus: ' + err.message, 'error');
    }
  };

  return (
    <section className="page active" id="page-inventory">
      <div className="page-header">
        <div>
          <span className="page-badge">INVENTORY MANAGEMENT</span>
          <h1 className="page-title">Manajemen Stok Buku</h1>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditData(null); setModalOpen(true); }}>
          <i className="fas fa-plus"></i> Tambah Buku
        </button>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <span className="stat-label">Total Judul Buku</span>
          <div className="stat-row-inner">
            <span className="stat-value">{totalBooks.toLocaleString()}</span>
            <span className="stat-trend text-green">+0 this month</span>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Stok Fisik</span>
          <div className="stat-row-inner">
            <span className="stat-value">{totalStock.toLocaleString()}</span>
            <span className="stat-sub">Total units</span>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-label text-red">Stok Menipis</span>
          <div className="stat-row-inner">
            <span className="stat-value text-red">{lowStock}</span>
            <span className="stat-sub text-red">Action required</span>
          </div>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-group filter-group-wide">
          <div className="search-input-wrapper">
            <i className="fas fa-search"></i>
            <input type="text" className="form-input" placeholder="Cari Judul atau ISBN..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="filter-group">
          <select className="form-select filter-select" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
            <option value="">Semua Kategori</option>
            {BOOK_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <select className="form-select filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">Semua Status</option>
            <option value="low">Stok Rendah</option>
            <option value="normal">Stok Normal</option>
          </select>
        </div>
      </div>

      <div className="card">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr><th>Kode Buku</th><th>Judul Buku</th><th>Kategori</th><th>Stok</th><th>Harga Satuan</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="skeleton-row">{Array.from({ length: 6 }).map((_, j) => <td key={j}>&nbsp;</td>)}</tr>
                ))
              ) : pageData.length === 0 ? (
                <tr><td colSpan="6" className="empty-state"><i className="fas fa-box-open"></i><p>Belum ada data buku</p></td></tr>
              ) : pageData.map(b => {
                const stockClass = b.stock <= b.min_stock ? 'stock-low' : b.stock > 50 ? 'stock-high' : 'stock-normal';
                return (
                  <tr key={b.id}>
                    <td className="cell-id">{b.code}</td>
                    <td>
                      <div className="cell-desc">{b.title}</div>
                      <div className="cell-desc-sub">{b.isbn ? `ISBN: ${b.isbn}` : ''}</div>
                    </td>
                    <td>{b.category}</td>
                    <td><span className={`stock-badge ${stockClass}`}>{b.stock}</span></td>
                    <td>{formatCurrency(b.price)}</td>
                    <td className="cell-actions">
                      <button className="action-btn action-edit" onClick={() => { setEditData(b); setModalOpen(true); }}>EDIT</button>
                      <button className="action-btn action-delete" onClick={() => handleDelete(b.id)}>HAPUS</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>Showing {filtered.length > 0 ? start + 1 : 0} of {filtered.length} entries</span>
          <Pagination total={filtered.length} perPage={perPage} currentPage={page} onPageChange={setPage} />
        </div>
      </div>

      <BookModal isOpen={modalOpen} onClose={() => setModalOpen(false)} editData={editData} onSaved={loadData} />
    </section>
  );
}
