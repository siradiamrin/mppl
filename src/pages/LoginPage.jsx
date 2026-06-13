import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/ui/Toast';

export default function LoginPage() {
  const { user, login, resetPassword } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState(() => localStorage.getItem('kb_remember_email') || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(() => !!localStorage.getItem('kb_remember_email'));
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot password modal
  const [showForgot, setShowForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const [resetErr, setResetErr] = useState('');

  useEffect(() => {
    if (user) navigate('/app');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);


  const handleLogin = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!email.trim()) { setError('Email wajib diisi.'); return; }
    if (password.length < 6) { setError('Password minimal 6 karakter.'); return; }

    setLoading(true);
    try {
      await login(email.trim(), password);
      if (remember) localStorage.setItem('kb_remember_email', email);
      else localStorage.removeItem('kb_remember_email');
      setSuccess('Login berhasil! Mengalihkan ke dashboard...');
      setTimeout(() => navigate('/app'), 800);
    } catch (err) {
      const msgs = {
        'Invalid login credentials': 'Email atau password salah. Silakan coba lagi.',
        'Email not confirmed': 'Email belum diverifikasi. Silakan cek inbox email Anda.',
        'Too many requests': 'Terlalu banyak percobaan login. Coba lagi nanti.',
      };
      setError(msgs[err.message] || `Terjadi kesalahan: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setResetMsg(''); setResetErr('');
    try {
      await resetPassword(resetEmail.trim());
      setResetMsg('Link reset password telah dikirim ke email Anda.');
    } catch (err) {
      setResetErr(`Gagal mengirim: ${err.message}`);
    }
  };

  return (
    <div className="auth-body">
      <div className="auth-container" role="main">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo" aria-hidden="true">
              <i className="fas fa-book-open"></i>
            </div>
            <h1 className="auth-title">Kurnia Buku Polman</h1>
            <p className="auth-subtitle">Sistem Informasi Monitoring & Manajemen SDM</p>
          </div>

          <form className="auth-form" onSubmit={handleLogin} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="loginEmail">EMAIL ADDRESS</label>
              <input type="email" id="loginEmail" className="form-input" placeholder="nama@perusahaan.com" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="loginPassword">PASSWORD</label>
              <div className="password-wrapper">
                <input type={showPassword ? 'text' : 'password'} id="loginPassword" className="form-input" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
                <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}>
                  <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true"></i>
                </button>
              </div>
            </div>

            <div className="form-row">
              <label className="checkbox-wrapper">
                <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
                <span className="checkbox-label">Ingat saya</span>
              </label>
              <a href="#" className="form-link" onClick={(e) => { e.preventDefault(); setShowForgot(true); }}>Lupa Password?</a>
            </div>

            {error && <div className="form-error" role="alert">{error}</div>}
            {success && <div className="form-success" role="status">{success}</div>}

            <button type="submit" className="btn btn-dark btn-full" disabled={loading}>
              {loading ? <><span className="spinner"></span> Memproses...</> : <>Masuk ke Dashboard <i className="fas fa-arrow-right btn-icon-right" aria-hidden="true"></i></>}
            </button>
          </form>

          <div className="auth-footer-link">
            <span>Belum punya akun?</span>
            <Link to="/register">Daftar di sini</Link>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgot && (
        <div className="modal-overlay" style={{ display: 'flex' }} onClick={e => { if (e.target === e.currentTarget) setShowForgot(false); }}>
          <div className="modal-sm">
            <div className="modal-header" style={{ padding: '0 0 16px' }}>
              <h2 className="modal-title">Reset Password</h2>
              <button className="modal-close" onClick={() => setShowForgot(false)}>&times;</button>
            </div>
            <form onSubmit={handleForgot}>
              <div className="form-group" style={{ marginBottom: 14 }}>
                <label className="form-label">EMAIL ADDRESS</label>
                <input type="email" className="form-input" placeholder="nama@perusahaan.com" value={resetEmail} onChange={e => setResetEmail(e.target.value)} required />
              </div>
              {resetMsg && <div className="form-success" style={{ marginBottom: 14 }}>{resetMsg}</div>}
              {resetErr && <div className="form-error" style={{ marginBottom: 14 }}>{resetErr}</div>}
              <button type="submit" className="btn btn-primary btn-full">
                Kirim Link Reset <i className="fas fa-paper-plane btn-icon-right" aria-hidden="true"></i>
              </button>
            </form>
          </div>
        </div>
      )}

      <footer className="auth-footer" role="contentinfo">
        <p>&copy; 2024 KURNIA BUKU POLMAN. ALL RIGHTS RESERVED.</p>
        <div className="footer-links">
          <a href="#" onClick={e => { e.preventDefault(); showToast('Halaman Privacy Policy sedang dalam pengembangan.', 'info'); }}>PRIVACY POLICY</a>
          <a href="#" onClick={e => { e.preventDefault(); showToast('Halaman Terms of Service sedang dalam pengembangan.', 'info'); }}>TERMS OF SERVICE</a>
          <a href="#" onClick={e => { e.preventDefault(); showToast('Hubungi kami di: admin@kurniabuku.com', 'info'); }}>CONTACT</a>
        </div>
      </footer>
    </div>
  );
}
