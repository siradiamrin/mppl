import { useState } from 'react';
import Modal from '../ui/Modal';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/Toast';
import { formatCurrency } from '../../utils/formatters';
import { downloadFile } from '../../utils/helpers';

export default function ExportModal({ isOpen, onClose, defaultFormat = 'pdf' }) {
  const { showToast } = useToast();
  const [format, setFormat] = useState(defaultFormat);
  const [period, setPeriod] = useState('month');
  const [sections, setSections] = useState({ financial: true, transactions: false, sdm: false });

  const toggleSection = (key) => {
    setSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data: trx } = await supabase.from('transactions').select('*').order('date', { ascending: false });
      const transactions = trx || [];
      const selected = Object.entries(sections).filter(([, v]) => v).map(([k]) => k);

      if (format === 'pdf') {
        let content = 'LAPORAN OPERASIONAL & KEUANGAN - KURNIA BUKU POLMAN\n';
        content += '='.repeat(60) + '\n\n';
        content += `Tanggal Cetak: ${new Date().toLocaleDateString('id-ID')}\n\n`;
        if (selected.includes('financial')) {
          const totalIncome = transactions.filter(t => t.type === 'pemasukan').reduce((s, t) => s + t.amount, 0);
          const totalExpense = transactions.filter(t => t.type === 'pengeluaran').reduce((s, t) => s + t.amount, 0);
          content += 'RINGKASAN FINANSIAL\n' + '-'.repeat(40) + '\n';
          content += `Total Pemasukan:  ${formatCurrency(totalIncome)}\n`;
          content += `Total Pengeluaran: ${formatCurrency(totalExpense)}\n`;
          content += `Saldo Bersih:     ${formatCurrency(totalIncome - totalExpense)}\n\n`;
        }
        if (selected.includes('transactions')) {
          content += 'DETAIL TRANSAKSI\n' + '-'.repeat(40) + '\n';
          transactions.forEach(t => {
            content += `${t.transaction_id}\t${t.date}\t${t.description}\t${t.type === 'pemasukan' ? '+' : '-'}${formatCurrency(t.amount)}\n`;
          });
        }
        downloadFile(content, 'laporan_keuangan.txt', 'text/plain');
      } else {
        let csv = 'ID,Tanggal,Deskripsi,Kategori,Tipe,Jumlah,Status\n';
        transactions.forEach(t => {
          csv += `"${t.transaction_id}","${t.date}","${t.description}","${t.category}","${t.type}","${t.amount}","${t.status}"\n`;
        });
        downloadFile(csv, 'laporan_keuangan.csv', 'text/csv');
      }
      onClose();
      showToast('Laporan berhasil diunduh');
    } catch (err) {
      showToast('Gagal export: ' + err.message, 'error');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Konfigurasi Ekspor Laporan">
      <form onSubmit={handleSubmit} style={{ padding: '0 24px 24px' }}>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Pilih Periode</label>
          <select className="form-select" value={period} onChange={e => setPeriod(e.target.value)}>
            <option value="month">Bulan Ini</option>
            <option value="quarter">Kuartal Ini</option>
            <option value="year">Tahun Ini</option>
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Data yang Disertakan</label>
          <div className="checkbox-group">
            <label className="checkbox-wrapper">
              <input type="checkbox" checked={sections.financial} onChange={() => toggleSection('financial')} />
              <span className="checkbox-label">Ringkasan Finansial</span>
            </label>
            <label className="checkbox-wrapper">
              <input type="checkbox" checked={sections.transactions} onChange={() => toggleSection('transactions')} />
              <span className="checkbox-label">Detail Transaksi</span>
            </label>
            <label className="checkbox-wrapper">
              <input type="checkbox" checked={sections.sdm} onChange={() => toggleSection('sdm')} />
              <span className="checkbox-label">Performa SDM</span>
            </label>
          </div>
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Pilih Format File</label>
          <div className="format-options">
            <label className={`format-option${format === 'pdf' ? ' active' : ''}`} onClick={() => setFormat('pdf')}>
              <input type="radio" name="exportFormat" value="pdf" checked={format === 'pdf'} readOnly />
              <i className="fas fa-file-pdf"></i>
              <span>PDF Document</span>
            </label>
            <label className={`format-option${format === 'excel' ? ' active' : ''}`} onClick={() => setFormat('excel')}>
              <input type="radio" name="exportFormat" value="excel" checked={format === 'excel'} readOnly />
              <i className="fas fa-file-excel"></i>
              <span>Excel Spreadsheet</span>
            </label>
          </div>
        </div>
        <div className="form-row-2" style={{ marginTop: 16 }}>
          <button type="button" className="btn btn-outline btn-full" onClick={onClose}>Batal</button>
          <button type="submit" className="btn btn-dark btn-full">Generate & Unduh</button>
        </div>
      </form>
    </Modal>
  );
}
