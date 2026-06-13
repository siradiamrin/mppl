import Modal from '../ui/Modal';

export default function ManualBookModal({ isOpen, onClose }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Manual Book"
      subtitle="Panduan Penggunaan Aplikasi"
      fullscreen={false}
    >
      <div className="modal-body" style={{ marginTop: '16px', textAlign: 'center', padding: '40px 20px' }}>
        <i className="fas fa-tools" style={{ fontSize: '3rem', color: 'var(--text-muted)', marginBottom: '16px' }}></i>
        <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '8px' }}>Coming Soon</h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Halaman panduan manual book sedang dalam tahap pengembangan.
        </p>
      </div>
    </Modal>
  );
}
