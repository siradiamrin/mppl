import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/Toast';
import { useAuth } from '../../hooks/useAuth';
import { generateTrxId } from '../../utils/helpers';
import { TRANSACTION_CATEGORIES } from '../../utils/constants';

export default function TransactionModal({ isOpen, onClose, editData, onSaved }) {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    description: '',
    category: '',
    type: 'pemasukan',
    amount: '',
  });

  useEffect(() => {
    if (editData) {
      setForm({
        date: editData.date || '',
        description: editData.description || '',
        category: editData.category || '',
        type: editData.type || 'pemasukan',
        amount: editData.amount || '',
      });
    } else {
      setForm({
        date: new Date().toISOString().split('T')[0],
        description: '',
        category: '',
        type: 'pemasukan',
        amount: '',
      });
    }
  }, [editData, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      date: form.date,
      description: form.description.trim(),
      category: form.category,
      type: form.type,
      amount: parseInt(form.amount),
      updated_at: new Date().toISOString(),
    };

    try {
      if (editData?.id) {
        const { error } = await supabase.from('transactions').update(payload).eq('id', editData.id);
        if (error) throw error;
        showToast('Transaksi berhasil diupdate');
      } else {
        payload.transaction_id = generateTrxId();
        payload.created_by = user?.id || null;
        const { error } = await supabase.from('transactions').insert(payload);
        if (error) throw error;
        showToast('Transaksi berhasil ditambahkan');
      }
      onSaved();
      onClose();
    } catch (err) {
      showToast('Gagal menyimpan: ' + err.message, 'error');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editData ? 'Edit Transaksi' : 'Tambah Transaksi Baru'}>
      <form onSubmit={handleSubmit} style={{ padding: '0 24px 24px' }}>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Tanggal</label>
          <input type="date" className="form-input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required />
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Deskripsi</label>
          <textarea className="form-input form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Masukkan detail transaksi..." required />
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Kategori</label>
          <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} required>
            <option value="">Pilih Kategori</option>
            {TRANSACTION_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Tipe</label>
          <select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} required>
            <option value="pemasukan">Pemasukan</option>
            <option value="pengeluaran">Pengeluaran</option>
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Jumlah (Rp)</label>
          <div className="currency-input">
            <span className="currency-prefix">Rp</span>
            <input type="number" className="form-input" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="0" min="0" required />
          </div>
        </div>
        <button type="submit" className="btn btn-primary btn-full">{editData ? 'Update Transaksi' : 'Simpan Transaksi'}</button>
        <button type="button" className="btn btn-outline btn-full" onClick={onClose} style={{ marginTop: 8 }}>Batal</button>
      </form>
    </Modal>
  );
}
