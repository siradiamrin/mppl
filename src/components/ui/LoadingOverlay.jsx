export default function LoadingOverlay({ show }) {
  if (!show) return null;

  return (
    <div className="page-loading-overlay" id="pageLoadingOverlay" aria-live="polite" style={{ display: 'flex' }}>
      <div className="page-loading-spinner">
        <div className="spinner-lg"></div>
        <p>Memuat data...</p>
      </div>
    </div>
  );
}
