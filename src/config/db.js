// FILE: src/config/db.js
require('dotenv').config(); // Ambil password dari .env
const { createClient } = require('@supabase/supabase-js');

// Ambil URL dan KEY dari file .env
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

// Cek apakah .env terbaca
if (!supabaseUrl || !supabaseKey) {
    console.error("❌ FATAL: File .env tidak terbaca atau kosong!");
    console.error("Pastikan file .env sejajar dengan package.json");
}

// Buat koneksi
const supabase = createClient(supabaseUrl, supabaseKey);

// Export agar bisa dipakai file lain
module.exports = supabase;