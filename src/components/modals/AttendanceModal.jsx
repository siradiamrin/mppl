import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/Toast';
import { ATTENDANCE_STATUSES } from '../../utils/constants';

export default function AttendanceModal({ isOpen, onClose, editData, staffList, onSaved }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    staff_id: '', date: '', check_in: '', check_out: '', status: 'Hadir',
  });

  useEffect(() => {
    if (editData) {
      setForm({
        staff_id: editData.staff_id || '',
        date: editData.date || '',
        check_in: editData.check_in || '',
        check_out: editData.check_out || '',
        status: editData.status || 'Hadir',
      });
    } else {
      setForm({ staff_id: '', date: '', check_in: '', check_out: '', status: 'Hadir' });
    }
  }, [editData, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      staff_id: parseInt(form.staff_id),
      date: form.date,
      check_in: form.check_in || null,
      check_out: form.check_out || null,
      status: form.status,
    };

    try {
      if (editData?.id) {
        const { error } = await supabase.from('attendance').update(payload).eq('id', editData.id);
        if (error) throw error;
        showToast('Kehadiran berhasil diupdate');
      } else {
        const { error } = await supabase.from('attendance').insert(payload);
        if (error) throw error;
        showToast('Kehadiran berhasil ditambahkan');
      }
      onSaved();
      onClose();
    } catch (err) {
      showToast('Gagal menyimpan: ' + err.message, 'error');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editData ? 'Edit Kehadiran' : 'Tambah Kehadiran'}>
      <form onSubmit={handleSubmit} style={{ padding: '0 24px 24px' }}>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Nama Staf</label>
          <select className="form-select" value={form.staff_id} onChange={e => setForm({ ...form, staff_id: e.target.value })} required>
            <option value="">Pilih Staff</option>
            {staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Tanggal</label>
          <input type="date" className="form-input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required />
        </div>
        <div className="form-row-2" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label className="form-label">Jam Masuk</label>
            <input type="time" className="form-input" value={form.check_in} onChange={e => setForm({ ...form, check_in: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Jam Keluar</label>
            <input type="time" className="form-input" value={form.check_out} onChange={e => setForm({ ...form, check_out: e.target.value })} />
          </div>
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Status</label>
          <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} required>
            {ATTENDANCE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button type="submit" className="btn btn-primary btn-full">Simpan</button>
        <button type="button" className="btn btn-outline btn-full" onClick={onClose} style={{ marginTop: 8 }}>Batal</button>
      </form>
    </Modal>
  );
}
