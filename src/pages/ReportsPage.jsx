import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/Toast';
import { formatCurrency, formatDate } from '../utils/formatters';
import { getCategoryBadgeClass, getStatusBadgeClass, CHART_COLORS } from '../utils/constants';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import ExportModal from '../components/modals/ExportModal';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function ReportsPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [period, setPeriod] = useState('month');
  const [stats, setStats] = useState({ netProfit: 0, growth: 0, attendance: 0 });
  const [chartData, setChartData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [totalSales, setTotalSales] = useState(0);
  const [recentActivity, setRecentActivity] = useState([]);
  const [periodDate, setPeriodDate] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState('pdf');

  async function loadReports() {
    try {
      const { data: transactions } = await supabase.from('transactions').select('*').order('date', { ascending: false });
      const { data: attData } = await supabase.from('attendance').select('*');
      const trx = transactions || [];
      const att = attData || [];

      const totalIncome = trx.filter(t => t.type === 'pemasukan').reduce((s, t) => s + t.amount, 0);
      const totalExpense = trx.filter(t => t.type === 'pengeluaran').reduce((s, t) => s + t.amount, 0);
      const netProfit = totalIncome - totalExpense;
      const growth = totalExpense > 0 ? Math.min(((totalIncome - totalExpense) / totalExpense * 100), 100).toFixed(1) : 0;
      const totalAtt = att.length;
      const presentAtt = att.filter(a => a.status === 'Hadir').length;
      const attRate = totalAtt > 0 ? ((presentAtt / totalAtt) * 100).toFixed(1) : 0;

      setStats({ netProfit: Math.abs(netProfit), growth: parseFloat(growth), attendance: parseFloat(attRate) });

      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setPeriodDate(`${firstDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${firstDay.getFullYear()} - ${lastDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${lastDay.getFullYear()}`);

      // Chart
      const weekData = { W1: { r: 0, e: 0 }, W2: { r: 0, e: 0 }, W3: { r: 0, e: 0 }, W4: { r: 0, e: 0 }, W5: { r: 0, e: 0 } };
      trx.forEach(t => {
        const day = new Date(t.date).getDate();
        const week = day <= 7 ? 'W1' : day <= 14 ? 'W2' : day <= 21 ? 'W3' : day <= 28 ? 'W4' : 'W5';
        if (t.type === 'pemasukan') weekData[week].r += t.amount / 1000000;
        else weekData[week].e += t.amount / 1000000;
      });
      setChartData({
        labels: ['W1', 'W2', 'W3', 'W4', 'W5'],
        datasets: [
          { label: 'Revenue', data: Object.values(weekData).map(w => w.r), backgroundColor: '#10b981', borderRadius: 4, barPercentage: 0.6 },
          { label: 'Expense', data: Object.values(weekData).map(w => w.e), backgroundColor: '#ef4444', borderRadius: 4, barPercentage: 0.6 },
        ],
      });

      // Categories
      const catData = {};
      trx.filter(t => t.type === 'pemasukan').forEach(t => { catData[t.category] = (catData[t.category] || 0) + t.amount; });
      const entries = Object.entries(catData).sort((a, b) => b[1] - a[1]);
      const maxVal = entries.length > 0 ? entries[0][1] : 1;
      setCategories(entries.slice(0, 4).map(([cat, amount], i) => ({ cat, amount, pct: (amount / maxVal * 100).toFixed(0), color: CHART_COLORS[i % CHART_COLORS.length] })));
      setTotalSales(Object.values(catData).reduce((s, v) => s + v, 0));

      setRecentActivity(trx.slice(0, 3));
    } catch (err) {
      console.error(err);
      showToast('Gagal memuat laporan', 'error');
    }
  }

  useEffect(() => { loadReports(); }, [period]);

  const chartOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: Rp ${ctx.parsed.y.toFixed(1)}M` } } },
    scales: { y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { callback: v => `${v}M` } }, x: { grid: { display: false } } },
  };

  return (
    <section className="page active" id="page-reports">
      <div className="page-header">
        <div>
          <span className="page-badge">FINANCIAL ANALYSIS</span>
          <h1 className="page-title">Laporan Operasional & Keuangan</h1>
        </div>
        <div className="header-actions" style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-dark" onClick={() => { setExportFormat('pdf'); setExportOpen(true); }}>
            <i className="fas fa-file-export"></i> Export Laporan
          </button>
        </div>
      </div>

      <div className="period-tabs">
        {['month', 'quarter', 'year'].map(p => (
          <button key={p} className={`period-tab${period === p ? ' active' : ''}`} onClick={() => setPeriod(p)}>
            {p === 'month' ? 'Bulan Ini' : p === 'quarter' ? 'Kuartal Ini' : 'Tahun Ini'}
          </button>
        ))}
        <span className="period-date">{periodDate}</span>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <span className="stat-label text-green">Laba Bersih</span>
          <span className="stat-value"><small>Rp</small> {stats.netProfit.toLocaleString('id-ID')}</span>
          <span className="stat-trend text-green">↗ +0% vs last month</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Pertumbuhan</span>
          <span className="stat-value">{stats.growth} <small>%</small></span>
          <div className="progress-bar"><div className="progress-fill" style={{ width: `${Math.min(Math.abs(stats.growth), 100)}%` }}></div></div>
          <span className="stat-sub">Target performance reach: 65%</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Rata-rata Kehadiran Staf</span>
          <span className="stat-value">{stats.attendance} <small>%</small></span>
          <span className="stat-sub">Excellent performance</span>
        </div>
      </div>

      <div className="charts-row">
        <div className="card chart-card-lg">
          <div className="card-header">
            <h3>Revenue vs Expense</h3>
            <div className="chart-legend">
              <span className="legend-item"><span className="legend-dot bg-green"></span> Revenue</span>
              <span className="legend-item"><span className="legend-dot bg-red"></span> Expense</span>
            </div>
          </div>
          <div className="chart-container">
            {chartData && <Bar data={chartData} options={chartOptions} />}
          </div>
        </div>
        <div className="card category-card">
          <h3 className="card-title" style={{ padding: '16px 20px 0' }}>Laporan Per Kategori</h3>
          <p className="card-subtitle" style={{ padding: '0 20px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Sales distribution by book type</p>
          <div className="category-list" style={{ padding: '16px 20px' }}>
            {categories.map((c, i) => (
              <div key={i} className="category-item">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="category-name">{c.cat}</div>
                  <div className="category-bar" style={{ width: `${c.pct}%`, background: c.color }}></div>
                </div>
                <span className="category-amount">{formatCurrency(c.amount)}</span>
              </div>
            ))}
          </div>
          <div className="category-total" style={{ padding: '0 20px 16px' }}>
            <span className="text-green">TOTAL SALES</span>
            <span className="stat-value">{formatCurrency(totalSales)}</span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Recent Financial Activity</h3>
          <a href="#" className="view-all-link" onClick={(e) => { e.preventDefault(); navigate('/app/transactions'); }}>View Ledger →</a>
        </div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th>Status</th></tr>
            </thead>
            <tbody>
              {recentActivity.map(t => (
                <tr key={t.id}>
                  <td className="cell-date">{formatDate(t.date)}</td>
                  <td className="cell-desc">{t.description}</td>
                  <td><span className={`badge ${getCategoryBadgeClass(t.category)}`}>{t.category.toUpperCase()}</span></td>
                  <td className={`cell-amount ${t.type === 'pemasukan' ? 'income' : 'expense'}`}>
                    {t.type === 'pemasukan' ? '+' : '-'} {formatCurrency(t.amount)}
                  </td>
                  <td><span className={`badge ${getStatusBadgeClass(t.status)}`}>{(t.status || 'completed').toUpperCase()}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ExportModal isOpen={exportOpen} onClose={() => setExportOpen(false)} defaultFormat={exportFormat} />
    </section>
  );
}
