# Deteksi Barang AI — Presentasi Project
### Sistem Deteksi Objek Real-Time Berbasis Web dengan YOLOv8

---

## 1. LATAR BELAKANG

Pemantauan objek secara manual memerlukan tenaga manusia yang besar dan rentan terhadap kesalahan.
Project ini hadir sebagai solusi otomatisasi deteksi barang menggunakan kecerdasan buatan (AI)
yang dapat berjalan langsung di browser — tanpa perlu instalasi aplikasi tambahan oleh pengguna akhir.

---

## 2. TUJUAN PROJECT

- Membangun sistem deteksi objek berbasis web yang dapat berjalan secara **real-time**
- Mendukung sumber kamera beragam: **Webcam lokal**, **IP Camera**, dan **RTSP stream**
- Memberikan antarmuka yang **mudah digunakan** dengan tampilan modern
- Memungkinkan deteksi dari **file gambar statis** selain live camera
- Menyediakan **log historis** untuk memantau hasil deteksi dari waktu ke waktu

---

## 3. TEKNOLOGI YANG DIGUNAKAN

### Backend (Server)
| Teknologi | Versi | Fungsi |
|---|---|---|
| Python | 3.12 | Bahasa pemrograman utama |
| FastAPI | 0.115.0 | Framework REST API + WebSocket |
| Uvicorn | 0.30.0 | ASGI server untuk menjalankan FastAPI |
| YOLOv8 (Ultralytics) | ≥ 8.2.0 | Model AI deteksi objek |
| OpenCV | ≥ 4.9.0 | Pemrosesan gambar dan stream kamera |
| PyTorch | ≥ 2.0 (CPU) | Engine inferensi AI |
| NumPy | ≥ 1.26.4 | Operasi array dan gambar |

### Frontend (Antarmuka)
| Teknologi | Versi | Fungsi |
|---|---|---|
| Next.js | 15.x | Framework React full-stack |
| React | 19.x | Library UI komponen |
| TypeScript | 5.x | Type-safe JavaScript |
| Tailwind CSS | 4.x | Styling cepat berbasis utility |
| Radix UI | 1.x | Komponen UI aksesibel |

---

## 4. ARSITEKTUR SISTEM

```
┌─────────────────────────────────────────────────────────────┐
│                     BROWSER (Frontend)                       │
│                                                             │
│  ┌───────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ VideoFeed │  │ DetectionList│  │   CameraControl      │  │
│  │ (live cam)│  │ (516px fixed)│  │ (webcam / RTSP)      │  │
│  └───────────┘  └──────────────┘  └──────────────────────┘  │
│                                                             │
│  ┌──────────────────────┐   ┌──────────────────────────┐    │
│  │   useDetection Hook  │   │   useWebSocket Hook      │    │
│  │  (state management)  │   │  (auto-reconnect ×3)     │    │
│  └──────────┬───────────┘   └────────────┬─────────────┘    │
└─────────────│────────────────────────────│──────────────────┘
              │ REST API                   │ WebSocket
              │ HTTP/JSON                  │ ws://localhost:8000
              ▼                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    FASTAPI BACKEND (Port 8000)               │
│                                                             │
│  REST Endpoints:          WebSocket:                        │
│  GET  /health             /ws/detection                     │
│  GET  /ping               ├─ Frame JPEG (base64)            │
│  POST /camera/start       ├─ Detection metadata             │
│  POST /camera/stop        └─ FPS, total objects             │
│  POST /camera/test                                          │
│  POST /detect/image                                         │
│                                                             │
│  ┌────────────────┐   ┌──────────────┐   ┌───────────────┐  │
│  │  CameraHandler │   │   Detector   │   │   config.py   │  │
│  │ (thread-safe)  │   │ (YOLOv8)     │   │  (parameter)  │  │
│  └────────┬───────┘   └──────┬───────┘   └───────────────┘  │
└───────────│──────────────────│──────────────────────────────┘
            │                  │
     ┌──────▼──────┐    ┌──────▼──────┐
     │  Webcam /   │    │  best.pt    │
     │  RTSP Cam   │    │ (Model AI)  │
     └─────────────┘    └─────────────┘
```

---

## 5. ALUR DATA (DATA FLOW)

```
Kamera / RTSP
     │
     ▼
CameraHandler.read_frame()
     │  frame (numpy array BGR)
     ▼
Detector.detect(frame)
     │  ├─ Bounding box (x1,y1,x2,y2)
     │  ├─ Class ID + nama kelas
     │  └─ Confidence score (0.0–1.0)
     ▼
Detector.encode_frame()
     │  JPEG → Base64 string
     ▼
WebSocket.send_json()
     │  { type, fps, frame, detections, total_objects }
     ▼
Browser: useWebSocket hook
     │
     ├─► VideoFeed → render <img src="data:image/jpeg;base64,...">
     ├─► DetectionList → tampilkan daftar + confidence bar
     ├─► StatsPanel → update FPS, jumlah objek, waktu sesi
     └─► DetectionLog → simpan histori (maks 500 entri, update tiap 5 detik)
```

---

## 6. FITUR UTAMA

### 6.1 Live Detection (Real-Time)
- Stream video langsung dari webcam atau IP camera
- Bounding box berwarna untuk setiap objek terdeteksi
- Tampilan FPS dan jumlah objek secara langsung
- WebSocket dengan **auto-reconnect** (hingga 3 kali)

### 6.2 Multi-Sumber Kamera
- **Webcam** — kamera USB/bawaan laptop (indeks 0)
- **RTSP Stream** — kamera IP / NVR via protokol `rtsp://`
- **HTTP Stream** — kamera IP via `http://` (MJPEG)
- Tombol **Test Koneksi** sebelum memulai streaming
- Format URL contoh tersedia langsung di antarmuka

### 6.3 Upload Gambar
- Seret & lepas (drag & drop) atau klik untuk unggah
- Format: JPG, PNG, WEBP (maks 10 MB)
- Hasil: gambar ber-anotasi + daftar deteksi dengan confidence

### 6.4 Log Deteksi
- Histori deteksi per 5 detik
- Tampilan: waktu, jumlah total, kelas terdeteksi
- Batas 500 entri terbaru
- Tombol hapus log

### 6.5 Panel Status & Statistik
- Indikator koneksi WebSocket (LIVE / CONNECTING / ERROR)
- FPS, total objek, durasi sesi
- Info model: jumlah kelas, threshold confidence, device (CPU/GPU)

---

## 7. PARAMETER KONFIGURASI

File: `backend/config.py`

| Parameter | Nilai Default | Keterangan |
|---|---|---|
| `CONFIDENCE_THRESHOLD` | `0.15` (15%) | Minimum keyakinan deteksi |
| `IOU_THRESHOLD` | `0.45` (45%) | Threshold tumpang-tindih bounding box |
| `FRAME_SKIP` | `2` | Lewati 2 frame sekali untuk hemat CPU |
| `JPEG_QUALITY` | `80` | Kualitas kompresi gambar (0–100) |
| `IMAGE_SIZE` | `640` | Ukuran input model YOLOv8 (px) |
| `MODEL_PATH` | `models/best.pt` | Lokasi file model AI |
| `MAX_RECONNECT_ATTEMPTS` | `3` | Batas percobaan ulang koneksi kamera |

> Untuk **mengganti model** (misal: deteksi wajah, kendaraan, dll):
> cukup ganti file `backend/models/best.pt` dengan model YOLOv8 baru.
> Nama kelas akan terbaca otomatis dari model.

---

## 8. STRUKTUR FILE PROJECT

```
deteksi-barang-web/
│
├── backend/
│   ├── models/
│   │   └── best.pt              ← Model YOLOv8 (wajib ada)
│   ├── main.py                  ← Entry point FastAPI + WebSocket
│   ├── camera.py                ← Pengelola kamera (lokal & RTSP)
│   ├── detector.py              ← Wrapper inferensi YOLOv8
│   ├── config.py                ← Semua parameter konfigurasi
│   └── requirements.txt         ← Dependensi Python
│
└── frontend/
    ├── app/
    │   ├── page.tsx             ← Halaman utama dashboard
    │   ├── layout.tsx           ← Root layout (metadata, dark mode)
    │   └── globals.css          ← CSS global
    ├── components/
    │   ├── VideoFeed.tsx        ← Tampilan video live
    │   ├── DetectionList.tsx    ← Daftar deteksi real-time (516px)
    │   ├── StatsPanel.tsx       ← Statistik FPS & objek
    │   ├── CameraControl.tsx    ← Kontrol kamera & RTSP
    │   ├── UploadZone.tsx       ← Upload gambar statis
    │   ├── DetectionLog.tsx     ← Log histori deteksi
    │   ├── ConnectionStatus.tsx ← Badge status koneksi
    │   └── ClassBadge.tsx       ← Label kelas berwarna
    ├── hooks/
    │   ├── useDetection.ts      ← State management deteksi
    │   └── useWebSocket.ts      ← Manajemen koneksi WebSocket
    └── types/
        └── detection.ts         ← TypeScript interface
```

---

## 9. MASALAH YANG DISELESAIKAN

### Masalah 1 — NumPy Build Error saat Instalasi
**Gejala:** `pip install -r requirements.txt` gagal karena NumPy mencoba dikompilasi dari source code (butuh compiler C).
**Penyebab:** Versi yang di-pin terlalu spesifik, tidak tersedia binary wheel untuk versi Python tersebut.
**Solusi:** Ubah constraint versi dari `==` menjadi `>=` dan gunakan flag `--prefer-binary` agar pip mengunduh wheel yang sudah dikompilasi.

---

### Masalah 2 — `OSError: [WinError 1114]` pada `c10.dll` (PyTorch)
**Gejala:** Server crash saat import PyTorch dengan error `DLL load failed`.
**Penyebab 1:** Python 3.14 tidak didukung oleh PyTorch — harus menggunakan Python 3.12.
**Penyebab 2:** Visual C++ Redistributable 2022 tidak terinstal. PyTorch ≥ 2.12 dibangun dengan MSVC 2022, sehingga memerlukan `VCRUNTIME143.dll` dan `MSVCP143.dll`.
**Solusi:**
1. Buat virtual environment baru menggunakan Python 3.12: `py -3.12 -m venv WEB_OBJECT`
2. Instal Visual C++ Redistributable 2022 dari Microsoft (`vc_redist.x64.exe`)

---

### Masalah 3 — Kamera RTSP / IP Cam Tidak Bisa Terhubung
**Gejala:** Kamera IP (Thyoni Tech) dan RTSP stream gagal dibuka oleh OpenCV.
**Penyebab:** OpenCV secara default tidak memaksa backend FFMPEG untuk network stream, dan tidak ada timeout — sehingga koneksi menggantung tanpa umpan balik.
**Solusi:**
- Paksa backend `cv2.CAP_FFMPEG` untuk semua URL jaringan
- Set `CAP_PROP_OPEN_TIMEOUT_MSEC = 10000` (10 detik)
- Set `CAP_PROP_READ_TIMEOUT_MSEC = 5000` (5 detik)
- Kurangi buffer: `CAP_PROP_BUFFERSIZE = 1`
- Tambah endpoint `POST /camera/test` untuk uji koneksi sebelum mulai streaming
- Tambah tombol **Test Koneksi** di antarmuka frontend beserta format URL contoh

---

### Masalah 4 — Container DetectionList Menyusut saat Mode RTSP
**Gejala:** Ketika beralih ke tab "RTSP / IP Cam", panel DetectionList (yang seharusnya 516px) ikut menyusut karena CameraControl menjadi lebih panjang.
**Penyebab:** Wrapper DetectionList menggunakan `flex-1 min-h-0` yang memperbolehkan flex container untuk menyusut di bawah ukuran eksplisit `h-[516px]`.
**Solusi:**
- Ubah wrapper DetectionList: `flex-1 min-h-0` → `flex-shrink-0`
- Ubah sidebar: `overflow-hidden` → `overflow-y-auto` (agar bisa di-scroll saat konten panjang)
- Semua panel di sidebar diberi `flex-shrink-0`

---

## 10. CARA MENJALANKAN PROJECT

### Langkah 1 — Persiapan Backend
```bash
# Masuk ke folder backend
cd deteksi-barang-web/backend

# Aktifkan virtual environment (Python 3.12)
.\WEB_OBJECT\Scripts\activate

# Install dependensi
pip install -r requirements.txt --prefer-binary

# Letakkan file model di:
# deteksi-barang-web/backend/models/best.pt

# Jalankan server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Langkah 2 — Persiapan Frontend
```bash
# Masuk ke folder frontend
cd deteksi-barang-web/frontend

# Install dependensi Node.js
npm install

# Jalankan development server
npm run dev
```

### Langkah 3 — Akses Aplikasi
| Akses | URL |
|---|---|
| Dashboard | `http://localhost:3000` |
| API Backend | `http://localhost:8000` |
| Dokumentasi API | `http://localhost:8000/docs` |
| Health Check | `http://localhost:8000/health` |

---

## 11. WORKFLOW PENGERJAAN

```
[1] Setup Project
     ├─ Inisialisasi Next.js 15 + TypeScript + Tailwind
     └─ Inisialisasi FastAPI + virtual environment Python 3.12

[2] Backend Core
     ├─ config.py      → Parameter terpusat
     ├─ detector.py    → Wrapper YOLOv8 (load model, detect, annotate, encode)
     ├─ camera.py      → Manajemen kamera (webcam & RTSP, thread-safe)
     └─ main.py        → FastAPI routes + WebSocket streaming

[3] Frontend Core
     ├─ useWebSocket   → Koneksi & auto-reconnect WebSocket
     ├─ useDetection   → State: frame, deteksi, FPS, log
     ├─ VideoFeed      → Render JPEG base64 dari WebSocket
     └─ page.tsx       → Layout dashboard dengan 3 tab

[4] Fitur Tambahan
     ├─ UploadZone     → Deteksi gambar statis
     ├─ DetectionLog   → Histori deteksi
     ├─ StatsPanel     → Statistik sesi
     └─ CameraControl  → Toggle webcam/RTSP + form URL

[5] Perbaikan & Debug
     ├─ Fix: NumPy build error → --prefer-binary
     ├─ Fix: WinError 1114    → Python 3.12 + VC++ 2022
     ├─ Fix: RTSP timeout     → CAP_FFMPEG + timeout props
     ├─ Add: /camera/test     → Endpoint uji koneksi
     ├─ Add: Test Koneksi UI  → Tombol + format URL contoh
     └─ Fix: Layout 516px     → flex-shrink-0 + overflow-y-auto

[6] Status Saat Ini
     ✓ Backend siap dijalankan
     ✓ Frontend siap dijalankan
     ✓ RTSP/IP Cam didukung
     ✓ Upload gambar berfungsi
     ✗ best.pt belum tersedia → wajib disediakan sebelum deteksi berjalan
```

---

## 12. CATATAN PENTING

> **Model AI (`best.pt`) harus ditempatkan di:**
> `deteksi-barang-web/backend/models/best.pt`
>
> Tanpa file ini, server tetap berjalan tetapi deteksi tidak akan berfungsi.
> Model bisa diganti kapan saja dengan model YOLOv8 lain — nama kelas akan terbaca otomatis.

---

*Dibuat dengan FastAPI · YOLOv8 · Next.js 15 · React 19 · Tailwind CSS*
