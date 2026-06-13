import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/Toast';
import { BOOK_CATEGORIES } from '../../utils/constants';

export default function BookModal({ isOpen, onClose, editData, onSaved }) {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    code: '',
    title: '',
    isbn: '',
    category: '',
    stock: '',
    min_stock: '5',
    price: '',
  });

  useEffect(() => {
    if (editData) {
      setForm({
        code: editData.code || '',
        title: editData.title || '',
        isbn: editData.isbn || '',
        category: editData.category || '',
        stock: editData.stock || '',
        min_stock: editData.min_stock || '5',
        price: editData.price || '',
      });
    } else {
      setForm({
        code: '',
        title: '',
        isbn: '',
        category: '',
        stock: '',
        min_stock: '5',
        price: '',
      });
    }
  }, [editData, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      code: form.code,
      title: form.title,
      isbn: form.isbn,
      category: form.category,
      stock: parseInt(form.stock),
      min_stock: parseInt(form.min_stock),
      price: parseInt(form.price),
      updated_at: new Date().toISOString(),
    };

    try {
      if (editData?.id) {
        const { error } = await supabase.from('books').update(payload).eq('id', editData.id);
        if (error) throw error;
        showToast('Buku berhasil diupdate');
      } else {
        const { error } = await supabase.from('books').insert(payload);
        if (error) throw error;
        showToast('Buku berhasil ditambahkan');
      }
      onSaved();
      onClose();
    } catch (err) {
      showToast('Gagal menyimpan: ' + err.message, 'error');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editData ? 'Edit Buku' : 'Tambah Buku Baru'}>
      <form onSubmit={handleSubmit} style={{ padding: '0 24px 24px' }}>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Kode Buku</label>
          <input type="text" className="form-input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} required />
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Judul Buku</label>
          <input type="text" className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">ISBN</label>
          <input type="text" className="form-input" value={form.isbn} onChange={e => setForm({ ...form, isbn: e.target.value })} />
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Kategori</label>
          <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} required>
            <option value="">Pilih Kategori</option>
            {BOOK_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-row-2">
          <div className="form-group" style={{ marginBottom: 14 }}>
            <label className="form-label">Stok</label>
            <input type="number" className="form-input" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} min="0" required />
          </div>
          <div className="form-group" style={{ marginBottom: 14 }}>
            <label className="form-label">Stok Minimal</label>
            <input type="number" className="form-input" value={form.min_stock} onChange={e => setForm({ ...form, min_stock: e.target.value })} min="0" required />
          </div>
        </div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label">Harga Satuan (Rp)</label>
          <input type="number" className="form-input" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} min="0" required />
        </div>
        <button type="submit" className="btn btn-primary btn-full">{editData ? 'Update Buku' : 'Simpan Buku'}</button>
        <button type="button" className="btn btn-outline btn-full" onClick={onClose} style={{ marginTop: 8 }}>Batal</button>
      </form>
    </Modal>
  );
}
