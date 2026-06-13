export default function Modal({ isOpen, onClose, title, subtitle, children, fullscreen = false }) {
  if (!isOpen) return null;

  const panelClass = fullscreen ? 'modal-fullscreen' : 'modal-panel';

  return (
    <div
      className="modal-overlay"
      style={{ display: 'flex' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className={panelClass}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{title}</h2>
            {subtitle && <p className="modal-subtitle">{subtitle}</p>}
          </div>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        {children}
      </div>
    </div>
  );
}
