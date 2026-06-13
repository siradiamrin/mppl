import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../ui/Toast';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
// Modal removed

export default function TopNavbar() {
  const { user, profile, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [manualBookOpen, setManualBookOpen] = useState(false);
  const dropdownRef = useRef(null);

  const name = profile?.full_name || user?.email || 'User';
  const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const isOverview = location.pathname === '/app' || location.pathname === '/app/';
  const isAnalytics = location.pathname.includes('/reports');

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const startTour = () => {
    const driverObj = driver({
      showProgress: true,
      steps: [
        { element: '#menu-dashboard', popover: { title: 'Dashboard', description: 'Lihat ringkasan aktivitas, statistik pendapatan, serta grafik operasional di sini.', side: "right", align: 'start' } },
        { element: '#menu-transactions', popover: { title: 'Transactions', description: 'Catat dan kelola semua riwayat pemasukan serta pengeluaran harian toko.', side: "right", align: 'start' } },
        { element: '#menu-inventory', popover: { title: 'Inventory', description: 'Pantau sisa stok buku, dan update harga serta kategori inventaris.', side: "right", align: 'start' } },
        { element: '#menu-staff-presence', popover: { title: 'Staff Presence', description: 'Catat jam masuk dan status absensi seluruh karyawan setiap harinya.', side: "right", align: 'start' } },
        { element: '#menu-reports', popover: { title: 'Reports', description: 'Analisis performa keuangan, dan ekspor data ke format PDF/Excel.', side: "right", align: 'start' } },
        { element: '#menu-faq', popover: { title: 'Help & FAQ', description: 'Temukan jawaban atas pertanyaan umum serta panduan sistem lainnya.', side: "right", align: 'start' } },
      ]
    });
    driverObj.drive();
  };

  return (
    <header className="top-navbar" role="banner">
      <div className="navbar-left">
        <h2 className="navbar-brand">Kurnia Buku Polman</h2>
        <nav className="navbar-tabs" id="navbarTabs" aria-label="Navigasi tab">
          <a
            href="#"
            className={`nav-tab${isOverview ? ' active' : ''}`}
            role="tab"
            aria-selected={isOverview}
            onClick={(e) => { e.preventDefault(); navigate('/app'); }}
          >Overview</a>
          <a
            href="#"
            className={`nav-tab${isAnalytics ? ' active' : ''}`}
            role="tab"
            aria-selected={isAnalytics}
            onClick={(e) => { e.preventDefault(); navigate('/app/reports'); }}
          >Analytics</a>
        </nav>
      </div>
      <div className="navbar-right">
        <button id="startTourBtn" className="navbar-icon" title="Panduan Penggunaan" aria-label="Panduan Penggunaan" onClick={startTour}>
          <i className="fas fa-question-circle"></i>
        </button>
        <div className="user-dropdown-container" ref={dropdownRef} style={{ position: 'relative' }}>
          <div
            className="user-avatar"
            id="userAvatarBtn"
            role="button"
            tabIndex={0}
            aria-label="Profil pengguna"
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            <span id="userAvatarInitial">{initials}</span>
          </div>

          <div className={`dropdown-menu ${dropdownOpen ? 'show' : ''}`}>
            <div className="dropdown-item" onClick={() => {
                setDropdownOpen(false);
                showToast(`Login sebagai: ${name}`, 'info');
              }}>
              <i className="fas fa-user"></i>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Profile ({name})</span>
            </div>
            <div className="dropdown-item" onClick={() => {
                setDropdownOpen(false);
                showToast('Fitur Manual Book akan segera hadir (Coming Soon)', 'info');
              }}>
              <i className="fas fa-book"></i>
              <span>Manual Book (Coming Soon)</span>
            </div>
            <div className="dropdown-item text-red" onClick={(e) => {
                e.preventDefault();
                setDropdownOpen(false);
                handleLogout();
              }}>
              <i className="fas fa-sign-out-alt"></i>
              <span>Logout</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
