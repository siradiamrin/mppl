import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/Toast';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { getCategoryBadgeClass } from '../../utils/constants';
import Pagination from '../ui/Pagination';

export default function ViewAllTransactionsModal({ isOpen, onClose }) {
  const { showToast } = useToast();
  const [data, setData] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 7;

  useEffect(() => {
    if (isOpen) loadData();
  }, [isOpen]);

  useEffect(() => {
    filterData();
  }, [search, month, data]);

  const loadData = async () => {
    try {
      const { data: trx } = await supabase.from('transactions').select('*').order('date', { ascending: false });
      setData(trx || []);
    } catch {
      showToast('Gagal memuat transaksi', 'error');
    }
  };

  const filterData = () => {
    let result = data;
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(t =>
        t.transaction_id.toLowerCase().includes(s) ||
        t.description.toLowerCase().includes(s) ||
        t.category.toLowerCase().includes(s)
      );
    }
    if (month) {
      result = result.filter(t => t.date.startsWith(month));
    }
    setFiltered(result);
    setPage(1);
  };

  const start = (page - 1) * perPage;
  const pageData = filtered.slice(start, start + perPage);
  const totalPages = Math.ceil(filtered.length / perPage);
  const totalAmount = filtered.filter(t => t.type === 'pemasukan').reduce((s, t) => s + t.amount, 0);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Riwayat Transaksi Lengkap" subtitle="Audit log transaksi keuangan Kurnia Buku Polman" fullscreen>
      <div className="modal-stats-row" style={{ display: 'flex', gap: 24, marginBottom: 16, padding: '0 0 16px', fontSize: '0.85rem' }}>
        <span>TOTAL TRANSAKSI TERFILTER: <strong>{filtered.length}</strong></span>
        <span>TOTAL NOMINAL: <strong className="text-green">{formatCurrency(totalAmount)}</strong></span>
      </div>
      <div className="filter-bar" style={{ marginBottom: 16 }}>
        <div className="filter-group filter-group-wide">
          <div className="search-input-wrapper">
            <i className="fas fa-search"></i>
            <input type="text" className="form-input" placeholder="Cari ID, deskripsi, atau kategori..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="filter-group">
          <input type="month" className="form-input" value={month} onChange={e => setMonth(e.target.value)} />
        </div>
      </div>
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID Transaksi</th>
              <th>Tanggal</th>
              <th>Deskripsi</th>
              <th>Kategori</th>
              <th>Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {pageData.length === 0 ? (
              <tr><td colSpan="5" className="empty-state"><i className="fas fa-inbox"></i><p>Tidak ada data</p></td></tr>
            ) : pageData.map(t => (
              <tr key={t.id}>
                <td className="cell-id">#{t.transaction_id}</td>
                <td className="cell-date">{formatDate(t.date)}</td>
                <td className="cell-desc">{t.description}</td>
                <td><span className={`badge ${getCategoryBadgeClass(t.category)}`}>{t.category.toUpperCase()}</span></td>
                <td className={`cell-amount ${t.type === 'pemasukan' ? 'income' : 'expense'}`}>
                  {t.type === 'pemasukan' ? '+' : '-'} {formatCurrency(t.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-footer">
        <span>Page {page} of {totalPages || 1}</span>
        <Pagination total={filtered.length} perPage={perPage} currentPage={page} onPageChange={setPage} />
      </div>
    </Modal>
  );
}
