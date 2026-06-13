import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/Toast';
import { formatCurrency, formatDate } from '../utils/formatters';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from 'chart.js';
import { Line } from 'react-chartjs-2';
import ViewAllTransactionsModal from '../components/modals/ViewAllTransactionsModal';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

export default function DashboardPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ income: 0, expense: 0, balance: 0 });
  const [recent, setRecent] = useState([]);
  const [staffPresence, setStaffPresence] = useState([]);
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showViewAll, setShowViewAll] = useState(false);

  useEffect(() => { loadDashboard(); }, []);

  async function loadDashboard() {
    setLoading(true);
    try {
      const { data: transactions, error } = await supabase
        .from('transactions').select('*').order('date', { ascending: false });
      if (error) throw error;
      const trx = transactions || [];

      const totalIncome = trx.filter(t => t.type === 'pemasukan').reduce((s, t) => s + t.amount, 0);
      const totalExpense = trx.filter(t => t.type === 'pengeluaran').reduce((s, t) => s + t.amount, 0);
      setStats({ income: totalIncome, expense: totalExpense, balance: totalIncome - totalExpense });
      setRecent(trx.slice(0, 5));

      // Chart data
      const yearData = {};
      for (let y = 2020; y <= 2024; y++) yearData[y] = { income: 0, expense: 0 };
      trx.forEach(t => {
        const year = new Date(t.date).getFullYear();
        if (yearData[year]) {
          if (t.type === 'pemasukan') yearData[year].income += t.amount;
          else yearData[year].expense += t.amount;
        }
      });
      const labels = Object.keys(yearData);
      setChartData({
        labels,
        datasets: [
          {
            label: 'Revenue', data: labels.map(y => yearData[y].income / 1000000),
            borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)',
            fill: true, tension: 0.4, pointRadius: 4, pointBackgroundColor: '#10b981', borderWidth: 2,
          },
          {
            label: 'Expense', data: labels.map(y => yearData[y].expense / 1000000),
            borderColor: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.05)',
            fill: true, tension: 0.4, pointRadius: 4, pointBackgroundColor: '#ef4444', borderWidth: 2,
          },
        ],
      });

      // Staff
      try {
        const { data: staffData } = await supabase.from('staff').select('*').eq('is_active', true);
        const { data: todayAtt } = await supabase.from('attendance').select('*, staff(*)').order('date', { ascending: false }).limit(10);
        const staffMap = new Map();
        (todayAtt || []).forEach(a => {
          if (!staffMap.has(a.staff_id) && a.staff) staffMap.set(a.staff_id, { name: a.staff.name, status: a.status });
        });
        if (staffMap.size === 0 && staffData) {
          staffData.slice(0, 5).forEach(s => staffMap.set(s.id, { name: s.name, status: 'Hadir' }));
        }
        setStaffPresence(Array.from(staffMap.values()).slice(0, 5));
      } catch (e) { console.warn('Staff error:', e); }
    } catch (err) {
      console.error('Dashboard error:', err);
      showToast('Gagal memuat dashboard. Periksa koneksi internet Anda.', 'error');
    } finally {
      setLoading(false);
    }
  }

  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: Rp ${ctx.parsed.y.toFixed(1)}M` } },
    },
    scales: {
      y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { callback: v => `${v}M` } },
      x: { grid: { display: false } },
    },
  };

  return (
    <section className="page active" id="page-dashboard">
      {/* Stats Cards */}
      <div className="stats-row">
        <div className="stat-card">
          <span className="stat-label">Total Pemasukan</span>
          <span className="stat-value text-green">{formatCurrency(stats.income)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Pengeluaran</span>
          <span className="stat-value">{formatCurrency(stats.expense)}</span>
        </div>
        <div className="stat-card stat-card-highlight">
          <span className="stat-label">Saldo Akhir</span>
          <span className="stat-value">{formatCurrency(stats.balance)}</span>
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="card chart-card">
        <div className="card-header">
          <h3>Revenue Trend (2020 - 2024)</h3>
          <span className="card-badge">CURRENCY IN MILLIONS IDR</span>
        </div>
        <div className="chart-container">
          {chartData && <Line data={chartData} options={chartOptions} />}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="dashboard-bottom">
        {/* Recent Transactions */}
        <div className="card">
          <h3 className="card-title" style={{ padding: '16px 20px 0' }}>Recent Transactions</h3>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr><th>ID</th><th>Date</th><th>Description</th><th>Category</th><th>Amount</th></tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="skeleton-row">{Array.from({ length: 5 }).map((_, j) => <td key={j}>&nbsp;</td>)}</tr>
                  ))
                ) : recent.length === 0 ? (
                  <tr><td colSpan="5" className="empty-state"><i className="fas fa-inbox"></i><p>Belum ada data transaksi</p></td></tr>
                ) : recent.map(t => (
                  <tr key={t.id}>
                    <td className="cell-id">{t.transaction_id}</td>
                    <td className="cell-date">{formatDate(t.date)}</td>
                    <td className="cell-desc">{t.description}</td>
                    <td>{t.category}</td>
                    <td className={`cell-amount ${t.type === 'pemasukan' ? 'income' : 'expense'}`}>
                      {t.type === 'pemasukan' ? '+' : '-'} {formatCurrency(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card-footer">
            <a href="#" className="view-all-link" onClick={(e) => { e.preventDefault(); setShowViewAll(true); }}>VIEW ALL TRANSACTIONS</a>
          </div>
        </div>

        {/* Staff Presence Widget */}
        <div className="card staff-widget">
          <h3 className="card-title" style={{ padding: '16px 20px 0' }}>Staff Presence</h3>
          <div className="staff-list">
            {staffPresence.length === 0 ? (
              <div className="empty-state"><p>Belum ada data staf</p></div>
            ) : staffPresence.map((s, i) => (
              <div key={i} className="staff-item">
                <span className="staff-item-name">{s.name}</span>
                <span className={`status-badge status-${s.status.toLowerCase()}`}>{s.status.toUpperCase()}</span>
              </div>
            ))}
          </div>
          <div className="card-footer">
            <a href="#" className="view-all-link" onClick={(e) => { e.preventDefault(); navigate('/app/staff'); }}>MANAGE STAFF</a>
          </div>
        </div>
      </div>

      <ViewAllTransactionsModal isOpen={showViewAll} onClose={() => setShowViewAll(false)} />
    </section>
  );
}
