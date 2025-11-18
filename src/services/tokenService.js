// FILE: src/services/tokenService.js

// Pastikan jalur ini mengarah ke file db.js Anda
// Naik satu folder (..), masuk config, ambil db
const db = require('../config/db'); 
const { v4: uuidv4 } = require('uuid');

class TokenService {
    
    // Fungsi membuat token acak & simpan ke DB
    async createDynamicToken() {
        // 1. Generate ID unik
        const token = uuidv4(); 
        
        // 2. Set waktu kadaluwarsa (30 detik dari sekarang)
        const now = new Date();
       // Ganti 30 menjadi 300 (5 Menit)
const expiresAt = new Date(now.getTime() + 3600 * 1000);
        // 3. Insert ke tabel 'kiosk_tokens'
        const { error } = await db
            .from('kiosk_tokens')
            .insert({
                token: token,
                expires_at: expiresAt.toISOString(),
                is_used: false
            });

        if (error) {
            console.error("Gagal simpan token:", error.message);
            throw error;
        }
        
        return token; // Kembalikan token agar bisa dijadikan QR
    }

    // Fungsi bersih-bersih token lama
    async cleanupOldTokens() {
        const now = new Date().toISOString();
        await db.from('kiosk_tokens').delete().lt('expires_at', now);
    }
}

module.exports = new TokenService();