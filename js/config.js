// ============================================
// SUPABASE CONFIGURATION
// ============================================
const SUPABASE_URL = 'https://vrnhfgprrkiigefvgrev.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZybmhmZ3BycmtpaWdlZnZncmV2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYyMjgyNTEsImV4cCI6MjA5MTgwNDI1MX0.zrPtHvDJy_gjI7PuF_3bwYVOYsjW_mgSgxKsAT9mnUE';

window.supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
if (!window.supabaseClient) {
    console.error("Supabase tidak berhasil dimuat dari CDN. Silakan cek koneksi internet Anda.");
}
