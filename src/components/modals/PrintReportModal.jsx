import { useState } from 'react';
import Modal from '../ui/Modal';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/Toast';
import { downloadFile } from '../../utils/helpers';

export default function PrintReportModal({ isOpen, onClose }) {
  const { showToast } = useToast();
  const [format, setFormat] = useState('pdf');
  const [period, setPeriod] = useState('month');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data: attData } = await supabase
        .from('attendance')
        .select('*, staff(name, initials)')
        .order('date', { ascending: false });
      const reportData = attData || [];

      if (format === 'pdf') {
        let content = 'LAPORAN ABSENSI KARYAWAN - KURNIA BUKU POLMAN\n';
        content += '='.repeat(60) + '\n\n';
        content += `Tanggal Cetak: ${new Date().toLocaleDateString('id-ID')}\n\n`;
        content += 'Nama Staf\t\tTanggal\t\tJam Masuk\tJam Keluar\tStatus\n';
        content += '-'.repeat(80) + '\n';
        reportData.forEach(a => {
          content += `${a.staff?.name || '-'}\t\t${a.date}\t\t${a.check_in || '--'}\t\t${a.check_out || '--'}\t\t${a.status}\n`;
        });
        downloadFile(content, 'laporan_absensi.txt', 'text/plain');
      } else {
        let csv = 'Nama Staf,Tanggal,Jam Masuk,Jam Keluar,Status\n';
        reportData.forEach(a => {
          csv += `"${a.staff?.name || '-'}","${a.date}","${a.check_in || '--'}","${a.check_out || '--'}","${a.status}"\n`;
        });
        downloadFile(csv, 'laporan_absensi.csv', 'text/csv');
      }
      onClose();
      showToast('Laporan berhasil diunduh');
    } catch (err) {
      showToast('Gagal generate laporan: ' + err.message, 'error');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Cetak Laporan Absensi">
      <form onSubmit={handleSubmit} style={{ padding: '0 24px 24px' }}>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Rentang Waktu</label>
          <select className="form-select" value={period} onChange={e => setPeriod(e.target.value)}>
            <option value="month">Bulan Ini</option>
            <option value="quarter">Kuartal Ini</option>
            <option value="year">Tahun Ini</option>
            <option value="custom">Custom</option>
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Format File</label>
          <div className="format-options">
            <label className={`format-option${format === 'pdf' ? ' active' : ''}`} onClick={() => setFormat('pdf')}>
              <input type="radio" name="printFormat" value="pdf" checked={format === 'pdf'} readOnly />
              <i className="fas fa-file-pdf"></i>
              <span>PDF</span>
            </label>
            <label className={`format-option${format === 'excel' ? ' active' : ''}`} onClick={() => setFormat('excel')}>
              <input type="radio" name="printFormat" value="excel" checked={format === 'excel'} readOnly />
              <i className="fas fa-file-excel"></i>
              <span>Excel/CSV</span>
            </label>
          </div>
        </div>
        <div className="modal-actions" style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-outline" onClick={onClose} style={{ flex: 1 }}>Batal</button>
          <button type="submit" className="btn btn-dark" style={{ flex: 1 }}>Unduh Laporan</button>
        </div>
      </form>
    </Modal>
  );
}
