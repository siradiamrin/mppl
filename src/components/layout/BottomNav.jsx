import { NavLink } from 'react-router-dom';

export default function BottomNav() {
  const links = [
    { to: '/app', icon: 'fa-th-large', label: 'Dashboard', end: true },
    { to: '/app/transactions', icon: 'fa-receipt', label: 'Transaksi' },
    { to: '/app/inventory', icon: 'fa-box', label: 'Inventory' },
    { to: '/app/staff', icon: 'fa-users', label: 'Staf' },
    { to: '/app/reports', icon: 'fa-chart-bar', label: 'Laporan' },
  ];

  return (
    <nav className="bottom-nav" id="bottomNav" role="navigation" aria-label="Navigasi bawah">
      {links.map(link => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.end}
          className={({ isActive }) => `bottom-nav-link${isActive ? ' active' : ''}`}
        >
          <i className={`fas ${link.icon}`}></i>
          <span>{link.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
