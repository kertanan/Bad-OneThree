const { ipcRenderer } = require('electron');
const QRCode = require('qrcode');
const { Html5Qrcode } = require('html5-qrcode');

// Path sudah benar karena Anda sudah memperbaiki folder 'services'
const tokenService = require('./services/tokenService'); 

// === SELECTOR ELEMENT HTML ===
const btnGenerate = document.getElementById('btn-generate');
const canvasGenerate = document.getElementById('qr-canvas');
const infoText = document.querySelector('.info-text');

// Scanner Selectors
const viewPlaceholder = document.getElementById('scan-placeholder');
const viewActive = document.getElementById('scan-active');
const btnStartScan = document.getElementById('btn-start-scan');
const btnStopScan = document.getElementById('btn-stop-scan');
const cameraSelect = document.getElementById('camera-select');
const resultBox = document.getElementById('scan-result');

// ============================================================
// LOGIKA 1: MANUAL QR GENERATOR
// ============================================================

let countdownInterval;

async function generateManualQR() {
    try {
        // Beri feedback visual tombol ditekan
        btnGenerate.disabled = true;
        btnGenerate.innerText = "Memproses...";
        infoText.innerText = "Membuat Token Baru...";
        infoText.style.color = "#666";
        
        // 1. Minta Service buat token baru ke DB
        const token = await tokenService.createDynamicToken();
        
        // 2. Gambar QR Code
        QRCode.toCanvas(canvasGenerate, token, { margin: 1, width: 180 }, function (error) {
            if (error) console.error(error);
        });

        // 3. Tampilkan Timer Mundur (Hanya visual, biar user tahu kapan expired)
        // Default expired 30 detik (sesuai tokenService.js)
        let timeLeft = 30; 
        
        if (countdownInterval) clearInterval(countdownInterval);
        
        infoText.innerText = `Token Valid: ${timeLeft} detik`;
        
        countdownInterval = setInterval(() => {
            timeLeft--;
            infoText.innerText = `Token Valid: ${timeLeft} detik`;
            
            if (timeLeft <= 0) {
                clearInterval(countdownInterval);
                infoText.innerText = "Token Kadaluwarsa. Klik tombol lagi.";
                infoText.style.color = "red";
            }
        }, 1000);

        // Bersihkan token sampah
        tokenService.cleanupOldTokens().catch(console.error);

    } catch (err) {
        console.error("Gagal generate token:", err);
        infoText.innerText = "Gagal! Cek koneksi database.";
        infoText.style.color = "red";
    } finally {
        // Hidupkan tombol kembali
        btnGenerate.disabled = false;
        btnGenerate.innerText = "Buat QR Baru";
    }
}

// Event Listener: HANYA Jalan saat KLIK TOMBOL
if (btnGenerate) {
    btnGenerate.addEventListener('click', () => {
        generateManualQR();
    });
}

// ============================================================
// LOGIKA 2: SCANNER KAMERA
// ============================================================

let html5Qrcode = null;
let isScanning = false;

window.addEventListener('DOMContentLoaded', async () => {
    // HAPUS baris 'setInterval' yang dulu ada disini.
    // Kita ganti dengan generate 1x saat buka aplikasi agar tidak kosong (Opsional)
    generateManualQR(); 

    // Setup Kamera
    html5Qrcode = new Html5Qrcode("reader");
    try {
        const devices = await Html5Qrcode.getCameras();
        if (devices && devices.length) {
            devices.forEach(device => {
                const option = document.createElement('option');
                option.value = device.id;
                option.innerText = device.label || `Kamera ${device.id}`;
                cameraSelect.appendChild(option);
            });
        } else {
            btnStartScan.disabled = true;
            btnStartScan.innerText = "Kamera Tidak Ditemukan";
        }
    } catch (err) {
        console.error("Izin kamera error:", err);
    }
});

// Tombol Start Scan
if (btnStartScan) {
    btnStartScan.addEventListener('click', async () => {
        viewPlaceholder.style.display = 'none';
        viewActive.style.display = 'flex';
        resultBox.classList.add('hidden');

        const cameraId = cameraSelect.value;
        if (cameraId) {
            try {
                await html5Qrcode.start(
                    cameraId, 
                    { fps: 10, qrbox: { width: 200, height: 200 } },
                    onScanSuccess,
                    onScanFailure
                );
                isScanning = true;
            } catch (err) {
                console.error(err);
                alert("Gagal kamera: " + err);
                stopCameraUI();
            }
        }
    });
}

// Tombol Stop Scan
if (btnStopScan) {
    btnStopScan.addEventListener('click', async () => {
        if (isScanning) {
            await html5Qrcode.stop();
            isScanning = false;
        }
        stopCameraUI();
    });
}

function stopCameraUI() {
    viewActive.style.display = 'none';
    viewPlaceholder.style.display = 'flex';
}

// Callback Sukses
async function onScanSuccess(decodedText, decodedResult) {
    if (!isScanning) return;

    resultBox.classList.remove('hidden', 'success', 'error');
    resultBox.innerText = "⏳ Memproses...";
    resultBox.style.display = "block";

    try {
        const response = await ipcRenderer.invoke('proses-absen', decodedText);
        
        if (response.success) {
            resultBox.innerHTML = `✅ ${response.message}`;
            resultBox.classList.add('success');
        } else {
            resultBox.innerText = `❌ ${response.message}`;
            resultBox.classList.add('error');
        }
    } catch (error) {
        resultBox.innerText = "❌ Error Sistem";
        resultBox.classList.add('error');
    }

    setTimeout(() => {
        resultBox.classList.add('hidden');
    }, 3000);
}

function onScanFailure(error) {}