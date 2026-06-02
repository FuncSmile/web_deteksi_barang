## PRD — Sistem Deteksi Barang Berbasis AI

---

```markdown
# Product Requirements Document (PRD)
# Sistem Deteksi Barang Real-time Berbasis YOLOv8

Version  : 1.0.0
Status   : Draft
Author   : Dli
Date     : Juni 2026

---

## 1. OVERVIEW

### 1.1 Latar Belakang
Sistem deteksi barang berbasis AI yang mampu mengenali 26 jenis
barang sehari-hari secara real-time melalui kamera CCTV/IP Camera.
Model dibangun menggunakan YOLOv8 yang telah dilatih dengan dataset
custom dan diintegrasikan ke dalam web dashboard interaktif.

### 1.2 Tujuan Produk
Membangun web dashboard yang menampilkan hasil deteksi objek
secara real-time dari kamera, dengan tampilan profesional yang
cocok untuk keperluan demo dan presentasi akademik.

### 1.3 Scope
IN SCOPE:
- Live detection dari CCTV/IP Camera via RTSP stream
- Fallback ke webcam laptop jika CCTV tidak tersedia
- Dashboard real-time dengan bounding box visualization
- Statistik deteksi per class
- Upload gambar untuk deteksi statis

OUT OF SCOPE:
- Autentikasi dan manajemen user
- Database penyimpanan history jangka panjang
- Multi-camera support
- Mobile app
- Cloud deployment

---

## 2. TARGET PENGGUNA

### 2.1 Primary User
- Presenter/Demonstrator (diri sendiri saat presentasi)

### 2.2 Secondary User
- Audiens presentasi (dosen, juri, teman)

### 2.3 User Goals
- Melihat sistem AI bekerja secara real-time
- Memahami apa saja yang bisa dideteksi sistem
- Melihat akurasi dan performa model secara visual

---

## 3. TECH STACK

### 3.1 Frontend
| Teknologi      | Versi    | Fungsi                        |
|----------------|----------|-------------------------------|
| Next.js        | 15.x     | Framework utama (App Router)  |
| TypeScript     | 5.x      | Type safety                   |
| TailwindCSS    | 4.x      | Styling                       |
| shadcn/ui      | Latest   | Komponen UI                   |
| WebSocket API  | Native   | Terima stream dari backend    |

### 3.2 Backend
| Teknologi      | Versi    | Fungsi                        |
|----------------|----------|-------------------------------|
| Python         | 3.10+    | Runtime                       |
| FastAPI        | 0.115+   | REST API + WebSocket server   |
| Ultralytics    | 8.x      | YOLO model inference          |
| OpenCV         | 4.x      | Baca RTSP stream              |
| Uvicorn        | Latest   | ASGI server                   |

### 3.3 Komunikasi
- WebSocket → streaming frame video real-time
- REST API  → kontrol kamera, upload gambar, ambil config

---

## 4. ARSITEKTUR SISTEM

### 4.1 Diagram Alur
```
CCTV/IP Cam (RTSP)
      ↓
 OpenCV Reader
      ↓
 YOLO Inference (best.pt)
      ↓
 Frame Encoding (base64 JPEG)
      ↓
 FastAPI WebSocket Server (:8000)
      ↓
 Next.js WebSocket Client (:3000)
      ↓
 Dashboard UI (browser)
```

### 4.2 Struktur Project
```
deteksi-barang-web/
├── backend/
│   ├── main.py              ← FastAPI entry point
│   ├── detector.py          ← YOLO inference engine
│   ├── camera.py            ← RTSP/webcam handler
│   ├── config.py            ← Konfigurasi global
│   ├── requirements.txt
│   └── models/
│       └── best.pt          ← Trained YOLO model
│
└── frontend/
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx          ← Dashboard utama
    │   ├── globals.css
    │   └── api/
    │       └── health/
    │           └── route.ts  ← Health check endpoint
    ├── components/
    │   ├── ui/               ← shadcn components
    │   ├── VideoFeed.tsx     ← Live video + bounding box
    │   ├── DetectionList.tsx ← List objek terdeteksi
    │   ├── StatsPanel.tsx    ← Panel statistik
    │   ├── UploadZone.tsx    ← Upload gambar
    │   ├── ConnectionStatus.tsx ← Status koneksi WS
    │   └── ClassBadge.tsx    ← Badge per class objek
    ├── hooks/
    │   ├── useWebSocket.ts   ← WebSocket connection hook
    │   └── useDetection.ts   ← Detection state management
    ├── lib/
    │   └── utils.ts          ← Helper functions
    ├── types/
    │   └── detection.ts      ← TypeScript interfaces
    └── package.json
```

---

## 5. FITUR & REQUIREMENTS

### 5.1 F01 — Live Video Detection (PRIORITAS UTAMA)

**Deskripsi:**
Menampilkan video feed real-time dari kamera dengan bounding box
dan label objek yang terdeteksi overlay di atas video.

**Requirements:**
- Baca stream dari RTSP URL atau webcam (index 0)
- Jalankan YOLO inference setiap frame
- Gambar bounding box dengan warna unik per class
- Tampilkan label class + confidence score di atas box
- Target frame rate: 10-15 FPS (real-time cukup untuk demo)
- Kirim frame ke frontend via WebSocket sebagai base64 JPEG
- Frontend decode dan tampilkan sebagai <img> yang diupdate

**Acceptance Criteria:**
- [ ] Video tampil tanpa lag > 500ms
- [ ] Bounding box muncul di posisi yang tepat
- [ ] Label terbaca jelas di semua ukuran layar
- [ ] FPS counter akurat ditampilkan

**Config yang dipakai:**
```python
CONFIDENCE_THRESHOLD = 0.15   # Optimal dari evaluasi model
IOU_THRESHOLD        = 0.45
FRAME_SKIP           = 2      # Proses 1 dari setiap 2 frame
JPEG_QUALITY         = 80     # Balance kualitas vs kecepatan
IMAGE_SIZE           = 640
```

---

### 5.2 F02 — Detection Sidebar (PRIORITAS UTAMA)

**Deskripsi:**
Panel di samping video yang menampilkan daftar objek yang
saat ini terdeteksi, diurutkan berdasarkan confidence score.

**Requirements:**
- Tampilkan nama class + jumlah instance yang terdeteksi
- Tampilkan confidence score tertinggi per class
- Update otomatis setiap frame baru diterima
- Highlight class yang confidence-nya tinggi (>0.7)
- Tampilkan total objek terdeteksi
- Gunakan warna yang konsisten per class

**Tampilan:**
```
┌─────────────────────┐
│ TERDETEKSI (4 obj)  │
├─────────────────────┤
│ 🔑 kunci      ×2   │
│    conf: 87%        │
├─────────────────────┤
│ 💻 laptop     ×1   │
│    conf: 92%        │
├─────────────────────┤
│ 📱 HP         ×1   │
│    conf: 76%        │
└─────────────────────┘
```

**Acceptance Criteria:**
- [ ] List update real-time mengikuti deteksi
- [ ] Tidak ada flicker saat update
- [ ] Sorted by confidence descending

---

### 5.3 F03 — Statistics Panel (PRIORITAS TINGGI)

**Deskripsi:**
Panel statistik yang menampilkan metrik performa sistem
secara real-time.

**Requirements:**
- FPS counter (frame per second aktual)
- Total objek unik terdeteksi sejak session dimulai
- Status koneksi WebSocket (Connected/Disconnected)
- Model info: nama model, jumlah class, threshold

**Tampilan:**
```
┌─────────────────────┐
│ STATISTIK SISTEM    │
├─────────────────────┤
│ Status  : ● LIVE    │
│ FPS     : 12        │
│ Detected: 4 objek   │
│ Session : 00:05:23  │
├─────────────────────┤
│ MODEL INFO          │
│ Classes : 26        │
│ Conf    : 15%       │
│ Model   : YOLOv8m   │
└─────────────────────┘
```

**Acceptance Criteria:**
- [ ] FPS akurat (tidak hardcoded)
- [ ] Session timer berjalan sejak connect
- [ ] Status indicator berubah warna saat disconnect

---

### 5.4 F04 — Camera Control (PRIORITAS TINGGI)

**Deskripsi:**
Kontrol untuk start/stop kamera dan switch antara
CCTV (RTSP) dan webcam laptop.

**Requirements:**
- Tombol Start / Stop detection
- Input field untuk RTSP URL
- Toggle switch: CCTV ↔ Webcam
- Status indicator kamera (active/inactive)
- Auto-reconnect jika koneksi RTSP terputus (max 3x retry)

**Acceptance Criteria:**
- [ ] Start/stop bekerja tanpa refresh halaman
- [ ] Switch CCTV/webcam tanpa restart server
- [ ] Error message jelas jika RTSP tidak bisa diakses

---

### 5.5 F05 — Upload Image Detection (PRIORITAS SEDANG)

**Deskripsi:**
Fitur upload gambar untuk deteksi statis — berguna sebagai
backup demo jika kamera bermasalah.

**Requirements:**
- Drag & drop atau klik untuk upload
- Support format: JPG, PNG, WEBP
- Maksimal ukuran file: 10MB
- Tampilkan hasil deteksi overlay di gambar yang diupload
- Tampilkan list objek terdeteksi + confidence
- Tombol download hasil (gambar dengan bounding box)

**Acceptance Criteria:**
- [ ] Upload response < 3 detik
- [ ] Bounding box tampil tepat di posisi objek
- [ ] Tombol download menghasilkan file yang bisa dibuka

---

### 5.6 F06 — Detection History Log (PRIORITAS RENDAH)

**Deskripsi:**
Log sederhana yang mencatat deteksi selama sesi berlangsung.
Disimpan di memory (in-memory), bukan database.

**Requirements:**
- Catat timestamp + class yang terdeteksi setiap 5 detik
- Tampilkan sebagai tabel scrollable
- Tombol clear log
- Export log sebagai CSV (opsional)

**Acceptance Criteria:**
- [ ] Log tidak menyebabkan memory leak (max 500 entri)
- [ ] Clear log bekerja tanpa refresh

---

## 6. API CONTRACT

### 6.1 REST Endpoints

#### GET /health
```json
Response 200:
{
  "status": "ok",
  "model_loaded": true,
  "model_path": "models/best.pt",
  "classes": 26,
  "device": "cuda"
}
```

#### POST /detect/image
```
Request : multipart/form-data
  - file: image file (JPG/PNG)
  - confidence: float (default: 0.15)

Response 200:
{
  "success": true,
  "detections": [
    {
      "class_id": 14,
      "class_name": "kunci",
      "confidence": 0.87,
      "bbox": {
        "x1": 120, "y1": 80,
        "x2": 240, "y2": 160
      }
    }
  ],
  "total_objects": 1,
  "image_base64": "data:image/jpeg;base64,..."
}
```

#### POST /camera/start
```json
Request:
{
  "source": "rtsp://192.168.1.100:554/stream",
  "type": "rtsp"   // atau "webcam"
}

Response 200:
{
  "success": true,
  "message": "Camera started"
}
```

#### POST /camera/stop
```json
Response 200:
{
  "success": true,
  "message": "Camera stopped"
}
```

### 6.2 WebSocket Endpoint

#### WS /ws/detection
```
Client → Server:
{
  "action": "ping"
}

Server → Client (setiap frame):
{
  "type": "frame",
  "timestamp": 1717123456789,
  "fps": 12.3,
  "frame": "data:image/jpeg;base64,...",
  "detections": [
    {
      "class_id": 14,
      "class_name": "kunci",
      "confidence": 0.87,
      "bbox": { "x1": 120, "y1": 80, "x2": 240, "y2": 160 }
    }
  ],
  "total_objects": 1
}

Server → Client (event):
{
  "type": "status",
  "status": "connected" | "camera_error" | "model_error",
  "message": "string"
}
```

---

## 7. TYPESCRIPT INTERFACES

```typescript
// types/detection.ts

interface BoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface Detection {
  class_id: number;
  class_name: string;
  confidence: number;
  bbox: BoundingBox;
}

interface WebSocketFrame {
  type: "frame" | "status";
  timestamp: number;
  fps?: number;
  frame?: string;           // base64 image
  detections?: Detection[];
  total_objects?: number;
  status?: string;
  message?: string;
}

interface CameraConfig {
  source: string;
  type: "rtsp" | "webcam";
}

interface ModelInfo {
  classes: number;
  confidence_threshold: number;
  iou_threshold: number;
  model_name: string;
  device: string;
}
```

---

## 8. UI/UX REQUIREMENTS

### 8.1 Layout
```
┌─────────────────────────────────────────────────┐
│ HEADER: Logo | Status Indicator | Model Info     │
├─────────────────────────────┬───────────────────┤
│                             │ Detection List     │
│      VIDEO FEED             │ (scrollable)       │
│      (16:9 ratio)           ├───────────────────┤
│      dengan bounding box    │ Statistics Panel   │
│                             ├───────────────────┤
│                             │ Camera Control     │
├─────────────────────────────┴───────────────────┤
│ TABS: [Live Detection] [Upload Image] [Log]      │
└─────────────────────────────────────────────────┘
```

### 8.2 Design System
```
Tema         : Dark mode (lebih cocok untuk demo AI)
Primary      : #6366f1 (indigo)
Background   : #0f0f0f
Surface      : #1a1a1a
Border       : #2a2a2a
Success      : #22c55e (hijau, confidence tinggi)
Warning      : #f59e0b (kuning, confidence sedang)
Danger       : #ef4444 (merah, disconnect/error)
Font         : Inter (system default)
```

### 8.3 Responsive
- Minimum: 1280px (laptop screen untuk presentasi)
- Tidak perlu mobile responsive (scope demo saja)

---

## 9. NON-FUNCTIONAL REQUIREMENTS

### 9.1 Performance
| Metrik | Target |
|---|---|
| Frame latency (capture → tampil) | < 500ms |
| Frame rate | 10-15 FPS |
| Upload image response | < 3 detik |
| WebSocket reconnect time | < 2 detik |

### 9.2 Reliability
- Auto-reconnect WebSocket maksimal 3x jika putus
- Fallback ke webcam jika RTSP gagal connect
- Error message yang jelas di UI jika backend down

### 9.3 Compatibility
- Browser: Chrome/Brave terbaru (tidak perlu cross-browser)
- OS: Linux Ubuntu (laptop kamu)
- Node.js: 20+
- Python: 3.10+

---

## 10. URUTAN DEVELOPMENT

### Phase 1 — Backend Core (Hari 1 Pagi)
```
1. Setup FastAPI project structure
2. Load YOLO model (detector.py)
3. OpenCV camera handler (camera.py)
4. WebSocket endpoint yang kirim frame
5. Test dengan curl/Postman
```

### Phase 2 — Frontend Core (Hari 1 Siang)
```
1. Setup Next.js 15 + Tailwind + shadcn
2. WebSocket hook (useWebSocket.ts)
3. VideoFeed component (tampilkan frame)
4. DetectionList component
5. Koneksi frontend ↔ backend
```

### Phase 3 — Polish & Feature (Hari 1 Sore)
```
1. StatsPanel component
2. Camera control (start/stop/switch)
3. Upload image feature
4. Error handling & reconnect logic
5. Dark mode styling final
```

### Phase 4 — Testing (Hari 1 Malam)
```
1. Test dengan webcam dulu
2. Test dengan RTSP (jika ada CCTV)
3. Test edge case: disconnect, file besar
4. Polish UI untuk presentasi
```

---

## 11. CARA MENJALANKAN

```bash
# Terminal 1 — Backend
cd deteksi-barang-web/backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2 — Frontend
cd deteksi-barang-web/frontend
npm install
npm run dev

# Akses di browser
http://localhost:3000
```

---

## 12. RISIKO & MITIGASI

| Risiko | Kemungkinan | Mitigasi |
|---|---|---|
| CCTV tidak bisa diakses saat demo | Tinggi | Fallback webcam laptop |
| Backend lag / FPS rendah | Sedang | Frame skip, turunkan resolusi |
| WebSocket disconnect saat demo | Sedang | Auto-reconnect + tombol manual |
| Model tidak deteksi objek | Rendah | Gunakan conf=0.15, siapkan foto demo |

---

## 13. DEFINISI DONE

Project dianggap selesai jika:
- [ ] Video feed tampil real-time dengan bounding box
- [ ] Sidebar list objek terdeteksi update real-time
- [ ] Statistics panel menampilkan FPS dan status
- [ ] Start/stop kamera berfungsi
- [ ] Upload gambar berfungsi sebagai backup
- [ ] Tidak ada error merah di console saat demo
- [ ] Tampilan rapi dan konsisten di layar 1080p
```

---

PRD ini sudah cukup lengkap untuk langsung dikasihkan ke Claude Code. Mau lanjut generate kodenya sekarang?