import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/Toast';
import { formatDateShort } from '../utils/formatters';
import Pagination from '../components/ui/Pagination';
import AttendanceModal from '../components/modals/AttendanceModal';
import PrintReportModal from '../components/modals/PrintReportModal';

export default function StaffPage() {
  const { showToast } = useToast();
  const [staffData, setStaffData] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [page, setPage] = useState(1);
  const perPage = 4;
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [printOpen, setPrintOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);
  useEffect(() => { filterData(); }, [search, dateFilter, attendance]);

  async function loadData() {
    setLoading(true);
    try {
      const { data: staff, error: sErr } = await supabase.from('staff').select('*').order('name');
      if (sErr) throw sErr;
      const { data: att, error: aErr } = await supabase.from('attendance').select('*, staff(name, initials)').order('date', { ascending: false });
      if (aErr) throw aErr;
      setStaffData(staff || []);
      setAttendance(att || []);
      if ((att || []).length > 0 && !dateFilter) {
        setDateFilter(att[0].date);
      }
    } catch (err) {
      showToast('Gagal memuat data staf. Periksa koneksi internet.', 'error');
    } finally {
      setLoading(false);
    }
  }

  function filterData() {
    let result = attendance;
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(a => (a.staff?.name || '').toLowerCase().includes(s));
    }
    if (dateFilter) result = result.filter(a => a.date === dateFilter);
    setFiltered(result);
    setPage(1);
  }

  const totalStaff = staffData.length;
  const dayAtt = dateFilter ? attendance.filter(a => a.date === dateFilter) : attendance;
  const present = dayAtt.filter(a => a.status === 'Hadir').length;
  const absent = dayAtt.filter(a => a.status !== 'Hadir').length;
  const start = (page - 1) * perPage;
  const pageData = filtered.slice(start, start + perPage);

  return (
    <section className="page active" id="page-staff">
      <div className="page-header">
        <div>
          <h1 className="page-title">Manajemen Absensi Karyawan</h1>
          <p className="page-desc">Pantau dan kelola kehadiran staf harian secara real-time.</p>
        </div>
        <button className="btn btn-outline" onClick={() => setPrintOpen(true)}>
          <i className="fas fa-print"></i> Cetak Laporan
        </button>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Total Karyawan</span>
            <i className="fas fa-users stat-icon"></i>
          </div>
          <span className="stat-value">{totalStaff}</span>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Hadir Hari Ini</span>
            <i className="fas fa-check-circle stat-icon text-green"></i>
          </div>
          <span className="stat-value text-green">{present}</span>
        </div>
        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Alasan / Absen</span>
            <i className="fas fa-exclamation-circle stat-icon text-red"></i>
          </div>
          <span className="stat-value text-red">{absent}</span>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <div className="search-input-wrapper">
            <i className="fas fa-calendar-alt"></i>
            <input type="date" className="form-input" value={dateFilter} onChange={e => setDateFilter(e.target.value)} />
          </div>
        </div>
        <div className="filter-group filter-group-wide">
          <div className="search-input-wrapper">
            <i className="fas fa-users"></i>
            <input type="text" className="form-input" placeholder="Cari nama staf..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr><th>Nama Staf</th><th>Tanggal</th><th>Jam Masuk</th><th>Jam Keluar</th><th>Status</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="skeleton-row">{Array.from({ length: 6 }).map((_, j) => <td key={j}>&nbsp;</td>)}</tr>
                ))
              ) : pageData.length === 0 ? (
                <tr><td colSpan="6" className="empty-state"><i className="fas fa-clipboard-list"></i><p>Belum ada data absensi</p></td></tr>
              ) : pageData.map(a => (
                <tr key={a.id}>
                  <td>{a.staff?.name || 'Unknown'}</td>
                  <td className="cell-date">{formatDateShort(a.date)}</td>
                  <td>{a.check_in || <span className="text-red">--</span>}</td>
                  <td>{a.check_out || <span className="text-red">--</span>}</td>
                  <td><span className={`status-badge status-${a.status.toLowerCase()}`}>{a.status}</span></td>
                  <td><button className="action-btn action-edit" onClick={() => { setEditData(a); setModalOpen(true); }}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>Menampilkan {filtered.length > 0 ? start + 1 : 0} dari {filtered.length} entri data</span>
          <Pagination total={filtered.length} perPage={perPage} currentPage={page} onPageChange={setPage} />
        </div>
      </div>

      <AttendanceModal isOpen={modalOpen} onClose={() => setModalOpen(false)} editData={editData} staffList={staffData} onSaved={loadData} />
      <PrintReportModal isOpen={printOpen} onClose={() => setPrintOpen(false)} />
    </section>
  );
}
