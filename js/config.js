// ============================================
// SUPABASE CONFIGURATION
// ============================================
const SUPABASE_URL = import.meta.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.SUPABASE_ANON_KEY;

window.supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
if (!window.supabaseClient) {
    console.error("Supabase tidak berhasil dimuat dari CDN. Silakan cek koneksi internet Anda.");
}
