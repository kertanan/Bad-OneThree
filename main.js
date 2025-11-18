const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const db = require('./src/config/db'); // Memanggil kunci database Anda

function createWindow() {
    const win = new BrowserWindow({
        width: 1000,
        height: 700,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false // Agar renderer.js bisa komunikasi ke sini
        }
    });

    win.loadFile('src/index.html');
    // win.webContents.openDevTools(); // Buka ini jika ingin lihat error log
}

app.whenReady().then(createWindow);

// --- LOGIKA ABSENSI (BACKEND) ---
ipcMain.handle('proses-absen', async (event, qrToken) => {
    try {
        console.log("Menerima Scan:", qrToken);

        // 1. Cek apakah QR Token ada di database Karyawan
        const { data: karyawan, error: errKaryawan } = await db
            .from('karyawan')
            .select('*, jadwal_kerja(*)') // Join ke tabel jadwal
            .eq('qr_token', qrToken)
            .single();

        if (errKaryawan || !karyawan) {
            return { success: false, message: "QR Code tidak dikenali!" };
        }

        // 2. Cek apakah dia sudah absen hari ini?
        const today = new Date().toISOString().split('T')[0]; // Format YYYY-MM-DD
        const { data: cekAbsen } = await db
            .from('absensi')
            .select('*')
            .eq('id_karyawan', karyawan.id_karyawan)
            .eq('tanggal_absensi', today)
            .single();

        if (cekAbsen) {
            return { success: false, message: `Halo ${karyawan.nama_lengkap}, Anda sudah absen hari ini.` };
        }

        // 3. Logika Waktu (Terlambat atau Tidak)
        // Ambil jam sekarang
        const now = new Date();
        const jamSekarang = now.toTimeString().split(' ')[0]; // Format HH:MM:SS
        
        // Ambil jam masuk dari jadwal karyawan
        const jamMasukBatas = karyawan.jadwal_kerja.jam_masuk_standar; 
        
        let status = 'Tepat Waktu';
        if (jamSekarang > jamMasukBatas) {
            status = 'Terlambat';
        }

        // 4. Simpan ke Tabel Absensi
        const { error: errInsert } = await db
            .from('absensi')
            .insert({
                id_karyawan: karyawan.id_karyawan,
                tanggal_absensi: today,
                jam_masuk: new Date().toISOString(), // Simpan timestamp lengkap
                status_kehadiran: status
            });

        if (errInsert) {
            console.error(errInsert);
            return { success: false, message: "Gagal menyimpan ke database." };
        }

        return { 
            success: true, 
            message: `Sukses! Halo ${karyawan.nama_lengkap}`,
            detail: `Status: ${status} (Masuk: ${jamSekarang})`
        };

    } catch (error) {
        console.error(error);
        return { success: false, message: "Terjadi kesalahan sistem." };
    }
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});