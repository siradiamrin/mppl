-- ============================================
-- KURNIA BUKU - Database Schema Setup
-- Run this in Supabase SQL Editor
-- ============================================

-- 1. Profiles table (extends Supabase Auth)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT NOT NULL,
  role TEXT DEFAULT 'Staff' CHECK (role IN ('Manager', 'Staff', 'Admin', 'Kasir')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id BIGSERIAL PRIMARY KEY,
  transaction_id TEXT UNIQUE NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT NOT NULL,
  detail TEXT,
  category TEXT NOT NULL,
  amount BIGINT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('pemasukan', 'pengeluaran')),
  status TEXT DEFAULT 'completed' CHECK (status IN ('completed', 'pending', 'paid')),
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Books (Inventory) table
CREATE TABLE IF NOT EXISTS books (
  id BIGSERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  isbn TEXT,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Umum',
  stock INTEGER DEFAULT 0,
  min_stock INTEGER DEFAULT 5,
  price BIGINT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Staff table
CREATE TABLE IF NOT EXISTS staff (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  initials TEXT NOT NULL,
  position TEXT DEFAULT 'Staff',
  email TEXT,
  phone TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Attendance table
CREATE TABLE IF NOT EXISTS attendance (
  id BIGSERIAL PRIMARY KEY,
  staff_id BIGINT REFERENCES staff(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in TIME,
  check_out TIME,
  status TEXT NOT NULL DEFAULT 'Hadir' CHECK (status IN ('Hadir', 'Izin', 'Sakit', 'Alfa')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(staff_id, date)
);

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE books ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Public profiles are viewable by authenticated users" ON profiles
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Users can insert their own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Transactions policies (all authenticated users can CRUD)
CREATE POLICY "Authenticated users can view transactions" ON transactions
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert transactions" ON transactions
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update transactions" ON transactions
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete transactions" ON transactions
  FOR DELETE USING (auth.role() = 'authenticated');

-- Books policies
CREATE POLICY "Authenticated users can view books" ON books
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert books" ON books
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update books" ON books
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete books" ON books
  FOR DELETE USING (auth.role() = 'authenticated');

-- Staff policies
CREATE POLICY "Authenticated users can view staff" ON staff
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert staff" ON staff
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update staff" ON staff
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete staff" ON staff
  FOR DELETE USING (auth.role() = 'authenticated');

-- Attendance policies
CREATE POLICY "Authenticated users can view attendance" ON attendance
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert attendance" ON attendance
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update attendance" ON attendance
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete attendance" ON attendance
  FOR DELETE USING (auth.role() = 'authenticated');

-- ============================================
-- TRIGGER: Auto-create profile on signup
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'Staff')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- SEED DATA
-- ============================================

-- Seed Staff
INSERT INTO staff (name, initials, position) VALUES
  ('Ahmad Fauzi', 'AF', 'Kasir'),
  ('Siti Aminah', 'SA', 'Staff'),
  ('Budi Santoso', 'BS', 'Staff'),
  ('Laila Fitri', 'LF', 'Kasir'),
  ('Rahmat Hidayat', 'RH', 'Staff')
ON CONFLICT DO NOTHING;

-- Seed Books
INSERT INTO books (code, isbn, title, category, stock, min_stock, price) VALUES
  ('KB-001', '978-602-1234-56-1', 'Kalkulus untuk Arsitek', 'Pendidikan', 42, 5, 125000),
  ('KB-012', '978-602-9876-54-2', 'Desain Minimalis Abad 21', 'Novel', 3, 5, 89000),
  ('KB-045', 'ATK-PAPER-045', 'Kertas A4 80gr Gold Premium', 'ATK', 120, 10, 55000),
  ('KB-089', '978-602-5555-11-0', 'Struktur Beton Bertulang', 'Pendidikan', 15, 5, 210000),
  ('KB-102', '978-602-7777-22-3', 'Novel Laskar Pelangi', 'Novel', 28, 5, 75000),
  ('KB-115', '978-602-8888-33-4', 'Fisika Dasar Universitas', 'Pendidikan', 8, 5, 195000),
  ('KB-130', 'ATK-PEN-130', 'Pulpen Pilot G2 0.5mm', 'ATK', 200, 20, 15000),
  ('KB-145', '978-602-3333-44-5', 'Komik One Piece Vol 100', 'Komik', 35, 5, 45000)
ON CONFLICT (code) DO NOTHING;

-- Seed Transactions
INSERT INTO transactions (transaction_id, date, description, detail, category, amount, type, status) VALUES
  ('TRX-9821', '2023-10-24', 'Buku Pendidikan Jasmani VII', 'Penjualan buku', 'Penjualan Buku', 1250000, 'pemasukan', 'completed'),
  ('TRX-9820', '2023-10-23', 'Pembayaran Listrik & Wifi', 'Tagihan bulanan', 'Operasional', 850000, 'pengeluaran', 'completed'),
  ('TRX-9819', '2023-10-23', 'Pengadaan ATK Kantor', 'Pembelian ATK', 'Inventaris', 2400000, 'pengeluaran', 'completed'),
  ('TRX-9818', '2023-10-22', 'Grosir Novel Best Seller', 'Penjualan grosir', 'Penjualan Buku', 5800000, 'pemasukan', 'completed'),
  ('TRX-9817', '2023-10-22', 'Biaya Maintenance Rak', 'Perbaikan rak', 'Operasional', 350000, 'pengeluaran', 'completed'),
  ('TRX-9822', '2023-10-13', 'Restock Alat Tulis', 'Vendor Stationery Global', 'Operasional', 1250000, 'pengeluaran', 'completed'),
  ('TRX-9823', '2023-10-14', 'Pembayaran Listrik', 'Tagihan Bulanan Toko', 'Operasional', 450000, 'pengeluaran', 'completed'),
  ('TRX-9824', '2023-10-15', 'Royalti Penulis Lokal', 'Transfer Bank Mandiri', 'Penjualan Buku', 8200000, 'pemasukan', 'paid'),
  ('TRX-9825', '2023-10-12', 'Penjualan Buku Teknik', 'Grosir Politeknik Negeri', 'Penjualan Buku', 4500000, 'pemasukan', 'completed'),
  ('TRX-9826', '2024-01-14', 'Pembayaran Invoice #772 - Cloud Infrastructure', NULL, 'Operasional', 4250000, 'pengeluaran', 'completed'),
  ('TRX-9827', '2024-01-15', 'Deposit Klien - Project Architecture A1', NULL, 'Pendapatan', 25000000, 'pemasukan', 'paid'),
  ('TRX-9828', '2024-01-16', 'Biaya Langganan Adobe Creative Cloud', NULL, 'Software', 850000, 'pengeluaran', 'completed'),
  ('TRX-9829', '2024-01-17', 'Retensi Proyek - Mall Jakarta Selatan', NULL, 'Pendapatan', 15000000, 'pemasukan', 'paid'),
  ('TRX-9830', '2024-01-18', 'Gaji Karyawan - Periode Januari (Internal)', NULL, 'Payroll', 45000000, 'pengeluaran', 'completed'),
  ('TRX-9831', '2024-01-19', 'Refund Pajak Tahunan - Entity ID 002', NULL, 'Lainnya', 2400000, 'pemasukan', 'completed'),
  ('TRX-9832', '2024-10-24', 'Restock Kamus Lengkap Bahasa', NULL, 'Inventory', 1250000, 'pengeluaran', 'completed'),
  ('TRX-9833', '2024-10-23', 'Bulk Sale SMA 1 Polman', NULL, 'Sales', 5400000, 'pemasukan', 'paid'),
  ('TRX-9834', '2024-10-22', 'PLN - Electricity Bill Oct', NULL, 'Utility', 850000, 'pengeluaran', 'completed')
ON CONFLICT (transaction_id) DO NOTHING;

-- Seed Attendance
INSERT INTO attendance (staff_id, date, check_in, check_out, status) VALUES
  (1, '2023-10-25', '08:00', '17:00', 'Hadir'),
  (2, '2023-10-25', '08:15', '17:00', 'Izin'),
  (3, '2023-10-25', NULL, NULL, 'Alfa'),
  (4, '2023-10-25', '07:55', '17:05', 'Hadir'),
  (5, '2023-10-25', '08:10', '17:00', 'Sakit'),
  (1, '2023-10-24', '08:00', '17:00', 'Hadir'),
  (2, '2023-10-24', '08:05', '17:00', 'Hadir'),
  (3, '2023-10-24', '08:30', '17:00', 'Hadir'),
  (4, '2023-10-24', '07:50', '17:10', 'Hadir'),
  (5, '2023-10-24', NULL, NULL, 'Izin')
ON CONFLICT (staff_id, date) DO NOTHING;
