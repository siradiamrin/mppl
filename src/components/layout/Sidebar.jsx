import { NavLink } from 'react-router-dom';

export default function Sidebar() {
  const links = [
    { to: '/app', icon: 'fa-th-large', label: 'Dashboard', end: true },
    { to: '/app/transactions', icon: 'fa-receipt', label: 'Transactions' },
    { to: '/app/inventory', icon: 'fa-box', label: 'Inventory' },
    { to: '/app/staff', icon: 'fa-users', label: 'Staff Presence' },
    { to: '/app/reports', icon: 'fa-chart-bar', label: 'Reports' },
  ];

  return (
    <aside className="sidebar" id="sidebar" role="navigation" aria-label="Menu utama">
      <div className="sidebar-header">
        <h3 className="sidebar-title">Kurnia Buku</h3>
        <span className="sidebar-subtitle">MANAGEMENT SYSTEM</span>
      </div>

      <nav className="sidebar-nav">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            id={`menu-${link.label.toLowerCase().replace(' ', '-')}`}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <i className={`fas ${link.icon}`}></i>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <NavLink to="/app/faq" id="menu-faq" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
          <i className="fas fa-question-circle"></i>
          <span>Help & FAQ</span>
        </NavLink>
      </div>
    </aside>
  );
}
