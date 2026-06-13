import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/ui/Toast';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: '' });
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (user) navigate('/app'); }, [user]);

  const getStrength = (pw) => {
    let s = 0;
    if (pw.length >= 8) s++;
    if (pw.length >= 12) s++;
    if (/[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return s;
  };

  const strengthLabels = ['', 'Sangat Lemah', 'Lemah', 'Cukup', 'Kuat', 'Sangat Kuat'];
  const strengthColors = ['transparent', '#ef4444', '#f59e0b', '#f59e0b', '#10b981', '#059669'];
  const strength = getStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');

    if (form.name.trim().length < 3) { setError('Nama minimal 3 karakter.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setError('Format email tidak valid.'); return; }
    if (form.password.length < 8) { setError('Password minimal 8 karakter.'); return; }
    if (!/[A-Z]/.test(form.password)) { setError('Password harus mengandung huruf kapital.'); return; }
    if (!/[0-9]/.test(form.password)) { setError('Password harus mengandung angka.'); return; }
    if (form.password !== form.confirm) { setError('Password dan konfirmasi tidak cocok.'); return; }
    if (!form.role) { setError('Silakan pilih jabatan.'); return; }

    setLoading(true);
    try {
      await register(form.email.trim(), form.password, { full_name: form.name.trim(), role: form.role });
      setSuccess('Akun berhasil dibuat! Silakan cek email untuk verifikasi, atau langsung login.');
      setTimeout(() => navigate('/'), 2000);
    } catch (err) {
      const msgs = {
        'User already registered': 'Email sudah terdaftar. Silakan gunakan email lain atau login.',
      };
      setError(msgs[err.message] || `Terjadi kesalahan: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-body">
      <div className="auth-container" role="main">
        <div className="auth-header" style={{ marginBottom: 24 }}>
          <div className="auth-logo" aria-hidden="true"><i className="fas fa-book-open"></i></div>
          <h1 className="auth-title">Kurnia Buku Polman</h1>
          <p className="auth-subtitle">Daftar Akun Pengelola Toko</p>
        </div>

        <div className="auth-card">
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">NAMA LENGKAP</label>
              <input type="text" className="form-input" placeholder="Masukkan nama lengkap" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">EMAIL PERUSAHAAN/PRIBADI</label>
              <input type="email" className="form-input" placeholder="example@kurniabuku.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">PASSWORD</label>
              <div className="password-wrapper">
                <input type={showPw ? 'text' : 'password'} className="form-input" placeholder="Min. 8 karakter" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={8} />
                <button type="button" className="password-toggle" onClick={() => setShowPw(!showPw)}>
                  <i className={`fas ${showPw ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
              {form.password && (
                <div className="password-strength">
                  <div className="strength-bar"><div className="strength-fill" style={{ width: `${strength * 20}%`, background: strengthColors[strength] }}></div></div>
                  <span className="strength-text" style={{ color: strengthColors[strength] }}>{strengthLabels[strength]}</span>
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">KONFIRMASI PASSWORD</label>
              <div className="password-wrapper">
                <input type={showConfirm ? 'text' : 'password'} className="form-input" placeholder="Ulangi password" value={form.confirm} onChange={e => setForm({ ...form, confirm: e.target.value })} required />
                <button type="button" className="password-toggle" onClick={() => setShowConfirm(!showConfirm)}>
                  <i className={`fas ${showConfirm ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">ROLE/JABATAN</label>
              <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} required>
                <option value="">Pilih Jabatan</option>
                <option value="Manager">Manager</option>
                <option value="Admin">Admin</option>
                <option value="Kasir">Kasir</option>
                <option value="Staff">Staff</option>
              </select>
            </div>

            {error && <div className="form-error" role="alert">{error}</div>}
            {success && <div className="form-success" role="status">{success}</div>}

            <button type="submit" className="btn btn-dark btn-full" disabled={loading}>
              {loading ? <><span className="spinner"></span> Memproses...</> : <>Buat Akun Sekarang <i className="fas fa-arrow-right btn-icon-right"></i></>}
            </button>
          </form>
        </div>

        <div className="auth-footer-link">
          <span>Sudah punya akun?</span>
          <Link to="/"><strong>Masuk di sini</strong></Link>
        </div>
      </div>

      <footer className="auth-footer" role="contentinfo">
        <p>&copy; 2024 KURNIA BUKU POLMAN. ALL RIGHTS RESERVED.</p>
        <div className="footer-links">
          <a href="#" onClick={e => { e.preventDefault(); showToast('Halaman Privacy Policy sedang dalam pengembangan.', 'info'); }}>Privacy Policy</a>
          <a href="#" onClick={e => { e.preventDefault(); showToast('Halaman Terms of Service sedang dalam pengembangan.', 'info'); }}>Terms of Service</a>
          <a href="#" onClick={e => { e.preventDefault(); showToast('Hubungi kami di: admin@kurniabuku.com', 'info'); }}>Help Center</a>
        </div>
      </footer>
    </div>
  );
}
