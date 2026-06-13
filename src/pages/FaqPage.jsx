import { useState } from 'react';

const faqData = [
  {
    question: 'Bagaimana cara mereset password akun staf saya?',
    answer: 'Anda dapat mengklik tautan "Lupa Password?" pada halaman Login. Masukkan email Anda, lalu sistem akan mengirimkan tautan untuk mereset password langsung ke email Anda. Jika email tidak ditemukan, silakan hubungi Administrator (Manager).',
  },
  {
    question: 'Apakah saya bisa menghapus transaksi yang salah input?',
    answer: 'Ya, Anda bisa. Buka menu Transactions, cari transaksi yang salah, lalu klik tombol "Hapus" berwarna merah pada kolom Aksi. Namun, pastikan Anda memiliki akses atau izin dari Manager karena semua riwayat penghapusan (audit) akan tercatat oleh sistem.',
  },
  {
    question: 'Apa perbedaan Stok Fisik dan Stok Menipis pada Inventory?',
    answer: 'Total Stok Fisik adalah jumlah keseluruhan buku yang ada di gudang. Sedangkan Stok Menipis (Low Stock) adalah peringatan dari sistem bahwa ada buku yang jumlah stoknya sudah mencapai batas minimum yang Anda tetapkan (Stok Minimum/Alert), sehingga perlu segera di-restock.',
  },
  {
    question: 'Bagaimana format ekspor laporan yang didukung?',
    answer: 'Saat ini sistem mendukung ekspor laporan ke dalam dua format utama: PDF Document untuk pencetakan dokumen formal, dan Excel Spreadsheet (CSV) untuk keperluan analisis data lanjutan menggunakan Microsoft Excel atau Google Sheets.',
  },
  {
    question: "Kenapa ada karyawan yang statusnya 'Alfa' di absensi padahal dia masuk?",
    answer: "Sistem secara otomatis akan mencatat status 'Alfa' jika karyawan belum melakukan Check-In hingga jam kerja berakhir. Admin atau pihak SDM bisa mengubah status ini secara manual dengan mengklik tombol \"Edit\" di menu Staff Presence dan memperbarui status serta Jam Masuk.",
  },
  {
    question: 'Data aplikasi lambat termuat, apa yang harus dilakukan?',
    answer: 'Ini biasanya disebabkan oleh koneksi internet yang kurang stabil, karena sistem kami menyimpan dan mengambil data langsung dari Cloud Database (Supabase) secara Real-Time. Silakan periksa koneksi WiFi atau internet Anda, lalu muat ulang (Refresh) halaman browser.',
  },
];

export default function FaqPage() {
  const [activeIndex, setActiveIndex] = useState(null);

  const toggle = (i) => {
    setActiveIndex(activeIndex === i ? null : i);
  };

  return (
    <section className="page active" id="page-faq">
      <div className="page-header">
        <div>
          <span className="page-badge">PUSAT BANTUAN</span>
          <h1 className="page-title">Frequently Asked Questions</h1>
          <p className="page-desc">Temukan jawaban atas pertanyaan yang paling sering diajukan seputar penggunaan sistem.</p>
        </div>
      </div>

      <div className="faq-container">
        {faqData.map((faq, i) => (
          <div key={i} className={`faq-item${activeIndex === i ? ' active' : ''}`}>
            <button className="faq-question" onClick={() => toggle(i)}>
              <span>{faq.question}</span>
              <i className="fas fa-chevron-down"></i>
            </button>
            <div
              className="faq-answer"
              style={{
                maxHeight: activeIndex === i ? '200px' : '0',
                overflow: 'hidden',
                transition: 'max-height 0.3s ease',
              }}
            >
              <p>{faq.answer}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
