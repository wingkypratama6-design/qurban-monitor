-- =====================================================
-- SCHEMA DATABASE MONITORING OPERASIONAL QURBAN
-- Supabase (PostgreSQL)
-- =====================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. PROFILES (User / Petugas)
-- =====================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'petugas' CHECK (role IN ('admin', 'petugas', 'viewer')),
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 2. DONATUR (Penyumbang)
-- =====================================================
CREATE TABLE IF NOT EXISTS donors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 3. HEWAN QURBAN
-- =====================================================
CREATE TABLE IF NOT EXISTS animals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  animal_code TEXT UNIQUE NOT NULL,          -- Contoh: QRB-2026-001
  animal_type TEXT NOT NULL CHECK (animal_type IN ('sapi', 'kambing', 'domba', 'unta')),
  weight_kg NUMERIC(8,2),
  status TEXT NOT NULL DEFAULT 'terdaftar' 
    CHECK (status IN ('terdaftar', 'siap_sembelih', 'sedang_disembelih', 'selesai_sembelih', 'didistribusi', 'batal')),
  donor_id UUID REFERENCES donors(id) ON DELETE SET NULL,
  purchase_price NUMERIC(12,0),
  notes TEXT,
  registered_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 4. LOG PENYEMBELIHAN
-- =====================================================
CREATE TABLE IF NOT EXISTS slaughter_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  animal_id UUID NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  slaughtered_at TIMESTAMPTZ DEFAULT NOW(),
  slaughtered_by UUID REFERENCES profiles(id),
  location TEXT,                             -- Contoh: Pos 1, Area A
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 5. DISTRIBUSI DAGING
-- =====================================================
CREATE TABLE IF NOT EXISTS distributions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  animal_id UUID NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  recipient_name TEXT NOT NULL,              -- Nama penerima / RT / lembaga
  recipient_type TEXT DEFAULT 'warga' 
    CHECK (recipient_type IN ('warga', 'fakir_miskin', 'yatim', 'lembaga', 'lainnya')),
  portion_kg NUMERIC(8,2),
  distributed_at TIMESTAMPTZ DEFAULT NOW(),
  distributed_by UUID REFERENCES profiles(id),
  location TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 6. INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_animals_status ON animals(status);
CREATE INDEX IF NOT EXISTS idx_animals_type ON animals(animal_type);
CREATE INDEX IF NOT EXISTS idx_animals_donor ON animals(donor_id);
CREATE INDEX IF NOT EXISTS idx_slaughter_animal ON slaughter_logs(animal_id);
CREATE INDEX IF NOT EXISTS idx_distribution_animal ON distributions(animal_id);

-- =====================================================
-- 7. ROW LEVEL SECURITY (RLS)
-- =====================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE donors ENABLE ROW LEVEL SECURITY;
ALTER TABLE animals ENABLE ROW LEVEL SECURITY;
ALTER TABLE slaughter_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE distributions ENABLE ROW LEVEL SECURITY;

-- Policies (sederhana: semua authenticated user bisa baca & tulis)
-- Untuk production, sesuaikan lebih ketat berdasarkan role

CREATE POLICY "Authenticated users can view profiles"
  ON profiles FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE POLICY "Authenticated can manage donors"
  ON donors FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated can manage animals"
  ON animals FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated can manage slaughter_logs"
  ON slaughter_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated can manage distributions"
  ON distributions FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =====================================================
-- 8. FUNCTION & TRIGGER: Auto update updated_at
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_donors_updated_at
  BEFORE UPDATE ON donors
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_animals_updated_at
  BEFORE UPDATE ON animals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 9. VIEW untuk Dashboard (opsional)
-- =====================================================
CREATE OR REPLACE VIEW dashboard_summary AS
SELECT
  (SELECT COUNT(*) FROM animals) AS total_hewan,
  (SELECT COUNT(*) FROM animals WHERE status = 'terdaftar') AS terdaftar,
  (SELECT COUNT(*) FROM animals WHERE status = 'siap_sembelih') AS siap_sembelih,
  (SELECT COUNT(*) FROM animals WHERE status IN ('sedang_disembelih', 'selesai_sembelih')) AS sudah_disembelih,
  (SELECT COUNT(*) FROM animals WHERE status = 'didistribusi') AS sudah_didistribusi,
  (SELECT COUNT(*) FROM animals WHERE animal_type = 'sapi') AS total_sapi,
  (SELECT COUNT(*) FROM animals WHERE animal_type = 'kambing') AS total_kambing,
  (SELECT COUNT(*) FROM animals WHERE animal_type = 'domba') AS total_domba,
  (SELECT COUNT(*) FROM donors) AS total_donatur;