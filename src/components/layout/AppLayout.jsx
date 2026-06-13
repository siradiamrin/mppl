import { Outlet } from 'react-router-dom';
import TopNavbar from './TopNavbar';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';

export default function AppLayout() {
  return (
    <div className="app-body">
      <TopNavbar />
      <div className="app-layout">
        <Sidebar />
        <main className="main-content" id="mainContent" role="main">
          <Outlet />
        </main>
      </div>
      <BottomNav />
      <footer className="app-footer" role="contentinfo">
        <span>KURNIA BUKU POLMAN • SISTEM MANAJEMEN TOKO BUKU • 2024</span>
        <span className="system-status"><span className="status-dot" aria-hidden="true"></span> SYSTEM LIVE</span>
      </footer>
    </div>
  );
}
