# PROJECT.md

# Digital Twin Mini Smart Car

## 1. Project Overview

### Deskripsi

Proyek ini merupakan implementasi Digital Twin berbasis Internet of Things (IoT) pada sebuah Mini Smart Car yang menggunakan ESP8266 NodeMCU sebagai mikrokontroler utama.

Sistem mengintegrasikan perangkat fisik dengan lingkungan virtual 3D untuk memvisualisasikan kondisi kendaraan dan informasi sensor secara real-time.

Kendaraan fisik dilengkapi sensor untuk mendeteksi kondisi lingkungan di sekitarnya. Data sensor dikirimkan ke aplikasi Digital Twin, kemudian diproses dan digunakan untuk memperbarui representasi virtual kendaraan.

Lingkungan virtual dirancang dalam bentuk 3D sederhana dengan bidang lantai kosong (empty environment). Tidak ada obstacle permanen yang ditentukan sebelumnya. Objek atau indikator virtual ditampilkan secara dinamis berdasarkan informasi yang diterima dari sensor.

Konsep utama proyek adalah membangun hubungan antara kondisi aktual perangkat fisik dan representasi digitalnya tanpa mengharuskan lingkungan virtual menjadi replika persis dari lingkungan fisik.

### Judul Proyek

**Implementasi Digital Twin Berbasis Internet of Things (IoT) pada Mini Smart Car dengan Integrasi Sensor untuk Monitoring Kondisi Kendaraan Secara Real-Time.**

---

## 2. Project Goals

Tujuan utama proyek:

1. Mengimplementasikan konsep Digital Twin pada Mini Smart Car berbasis ESP8266.
2. Mengintegrasikan sensor fisik untuk memperoleh informasi kondisi lingkungan.
3. Mengirimkan data sensor dari perangkat fisik ke aplikasi secara real-time.
4. Membuat lingkungan virtual 3D sebagai representasi digital kendaraan.
5. Memvisualisasikan perubahan kondisi kendaraan dan sensor berdasarkan data aktual.
6. Menerapkan komunikasi dua arah antara aplikasi dan perangkat fisik untuk mendukung monitoring dan kendali kendaraan.

### Expected Outcome

Hasil akhir yang diharapkan adalah aplikasi Digital Twin yang mampu:

- Menampilkan model kendaraan virtual dalam lingkungan 3D.
- Menampilkan status kendaraan secara real-time.
- Menerima dan memvisualisasikan data sensor.
- Memunculkan indikator atau representasi objek ketika sensor mendeteksi kondisi tertentu.
- Menampilkan informasi jarak objek berdasarkan sensor ultrasonic.
- Menampilkan kecepatan putaran roda berdasarkan sensor hall effect.
- Memberikan kontrol dasar terhadap kendaraan fisik melalui aplikasi, apabila integrasi kontrol berhasil diterapkan.

---

## 3. Core Concept

### 3.1 Digital Twin Environment

Lingkungan virtual menggunakan pendekatan **Empty 3D Environment**.

Karakteristik lingkungan:

- Menggunakan bidang datar sebagai lantai.
- Tidak membutuhkan pemetaan atau scanning ruangan fisik.
- Tidak memiliki obstacle permanen.
- Menggunakan perspektif kamera 3D.
- Kendaraan virtual ditempatkan pada lingkungan tersebut.
- Objek atau indikator deteksi dibuat secara dinamis berdasarkan data sensor.

Lingkungan virtual bukan representasi geometris yang identik dengan arena fisik. Lingkungan tersebut merupakan media visualisasi kondisi kendaraan dan hasil pengamatan sensor.

### 3.2 Dynamic Sensor-Based Visualization

Sistem menggunakan pendekatan state-based visualization dan event-driven rendering.

Artinya, visualisasi 3D berubah berdasarkan state yang diterima dari perangkat fisik.

Contoh perilaku:

| Kondisi Sensor | Perilaku Visualisasi |
|---|---|
| Ultrasonic tidak mendeteksi objek dalam ambang jarak | Indikator obstacle tidak aktif |
| Ultrasonic mendeteksi objek | Indikator obstacle muncul |
| Jarak objek berubah | Informasi jarak diperbarui |
| Hall effect membaca putaran roda | Nilai kecepatan roda (RPM) diperbarui |
| Roda berhenti | Nilai RPM menjadi 0 |

Representasi objek virtual tidak dimaksudkan sebagai rekonstruksi objek fisik yang sebenarnya.

Contohnya, ketika ultrasonic mendeteksi objek pada jarak 15 cm, aplikasi dapat menampilkan representasi obstacle sederhana di depan kendaraan dengan informasi jarak 15 cm.

Sensor tidak mengetahui identitas, bentuk, atau koordinat absolut objek tersebut.

### 3.3 Physical-to-Digital Synchronization

Perangkat fisik menjadi sumber data aktual.

Alur utama:

1. Sensor membaca kondisi lingkungan.
2. ESP8266 memproses pembacaan sensor.
3. Data dikirimkan melalui protokol komunikasi.
4. Backend menerima dan memvalidasi data.
5. Digital Twin State diperbarui.
6. Frontend menerima perubahan state.
7. Visualisasi 3D diperbarui.

### 3.4 Bidirectional Communication

Sistem dirancang untuk mendukung komunikasi dua arah.

**Physical to Digital:**
- Data sensor.
- Status kendaraan.
- Informasi jarak.
- Kecepatan putaran roda.

**Digital to Physical:**
- Perintah bergerak maju.
- Perintah mundur.
- Perintah belok.
- Perintah berhenti.

Perintah kendali hanya dijalankan jika perangkat fisik terhubung dan menerima perintah yang valid.

Data sensor aktual tetap menjadi sumber kebenaran untuk kondisi perangkat fisik. Perintah dari aplikasi tidak boleh dianggap sebagai bukti bahwa kendaraan sudah berhasil melakukan gerakan.

---

## 4. Hardware Scope

### 4.1 Main Controller

**ESP8266 NodeMCU**

Tanggung jawab:
- Membaca sensor.
- Mengolah data sensor.
- Mengirim data ke backend.
- Menerima perintah dari aplikasi.
- Mengendalikan motor melalui motor driver.

### 4.2 Sensors

**Hall Effect Sensor**

Fungsi:
- Membaca pulsa magnet yang dipasang pada roda.
- Menghasilkan data putaran roda (RPM) sebagai dasar informasi kecepatan kendaraan.

Keterbatasan:
- Hanya membaca putaran roda, bukan posisi atau jarak objek di sekitar kendaraan.
- Perlu kalibrasi jumlah magnet per revolusi dan interval sampling untuk menghitung RPM.
- Tidak mengidentifikasi objek.

**HC-SR04 Ultrasonic Sensor**

Fungsi:
- Mengukur jarak objek di depan kendaraan.
- Memberikan informasi jarak untuk obstacle detection.
- Menjadi sumber data utama untuk visualisasi jarak objek.

Keterbatasan:
- Tidak mengenali jenis objek.
- Tidak menghasilkan koordinat absolut objek.
- Memiliki batas jangkauan dan sudut deteksi.

Catatan: Pin ECHO HC-SR04 menggunakan level logika 5V. Tegangan harus diturunkan menjadi level aman 3.3V sebelum dihubungkan ke GPIO ESP8266.

### 4.3 Vehicle Components

Komponen kendaraan yang direncanakan:

- ESP8266 NodeMCU.
- Hall effect sensor (magnet pada roda).
- HC-SR04 Ultrasonic.
- Chassis mobil 2WD.
- Dua DC geared motors.
- Motor driver TB6612FNG atau alternatif yang kompatibel.
- Roda dan caster wheel.
- Baterai dan regulator daya yang sesuai.

Pemilihan motor driver dan sumber daya harus memperhatikan kebutuhan arus motor.

---

## 5. Software Scope

### 5.1 Frontend

Teknologi yang direncanakan:

- Deno.
- Vite.
- Vue 3.
- TypeScript.
- Three.js.

Tanggung jawab frontend:

1. Menyediakan dashboard Digital Twin.
2. Merender lingkungan virtual 3D.
3. Menampilkan model Mini Smart Car.
4. Menampilkan informasi sensor.
5. Memvisualisasikan obstacle detection.
6. Menampilkan status koneksi perangkat.
7. Menyediakan kontrol dasar kendaraan.
8. Memperbarui visualisasi berdasarkan Digital Twin State.

Three.js digunakan untuk membangun lingkungan dan objek 3D.

Frontend harus memisahkan logika visualisasi dari logika komunikasi perangkat.

### 5.2 Backend

Teknologi yang direncanakan:

- Python.
- uv sebagai dependency dan project manager.
- FastAPI.
- MQTT client.

Tanggung jawab backend:

1. Menerima data dari ESP8266.
2. Memvalidasi payload.
3. Mengelola Digital Twin State.
4. Mendistribusikan pembaruan state ke frontend.
5. Mengirim perintah kendali ke perangkat.
6. Mengelola status koneksi perangkat.
7. Menyediakan API untuk dashboard.

Backend bertindak sebagai penghubung antara perangkat fisik dan frontend.

### 5.3 Communication Protocol

Protokol utama yang direncanakan adalah MQTT.

Komponen komunikasi:

- ESP8266 sebagai MQTT client.
- Backend sebagai pengelola komunikasi aplikasi.
- MQTT broker sebagai perantara pesan.
- Frontend menerima pembaruan melalui WebSocket dari backend.

Contoh topic:

```text
mini-car/telemetry
mini-car/status
mini-car/command
mini-car/connection
```

Contoh arah komunikasi:

```text
ESP8266
   |
   | Publish telemetry
   v
MQTT Broker
   |
   v
Backend
   |
   | WebSocket
   v
Frontend
   |
   v
3D Visualization
```

Untuk kendali:

```text
Frontend
   |
   | HTTP API
   v
Backend
   |
   | Publish command
   v
MQTT Broker
   |
   v
ESP8266
```

MQTT broker dapat menggunakan Mosquitto dalam lingkungan pengembangan lokal.

### 5.4 Database

Database tidak menjadi prioritas pada tahap awal.

Jika dibutuhkan untuk menyimpan histori pembacaan sensor, PostgreSQL dapat ditambahkan pada tahap pengembangan berikutnya.

Versi awal cukup menggunakan state in-memory pada backend.

---

## 6. Main Features

### Feature 1: 3D Digital Twin Environment

Menyediakan lingkungan 3D minimalis.

Komponen:
- Ground plane.
- Lighting.
- Camera controls.
- Virtual vehicle.
- Sensor visualization.
- Dynamic obstacle indicator.

Tidak perlu membuat arena dengan dinding, ruangan, atau obstacle permanen.

### Feature 2: Real-Time Sensor Monitoring

Menampilkan informasi sensor secara langsung.

Informasi yang ditampilkan:

- Ultrasonic distance (cm).
- Hall effect wheel speed (RPM).
- Vehicle status.
- Device connection status.
- Last sensor update.

### Feature 3: Dynamic Obstacle Visualization

Representasi obstacle ditampilkan berdasarkan hasil pembacaan ultrasonic.

Perilaku:
- Ketika objek terdeteksi dalam ambang jarak, indikator obstacle muncul.
- Informasi jarak diperbarui berdasarkan pembacaan sensor.
- Ketika objek tidak lagi terdeteksi, indikator diperbarui sesuai mekanisme validasi dan timeout.

Representasi obstacle hanya merupakan visualisasi hasil pengukuran sensor, bukan rekonstruksi objek fisik.

### Feature 4: Wheel Speed Monitoring

Hall effect digunakan untuk membaca putaran roda.

Perilaku:
- Nilai RPM diperbarui berdasarkan pulsa magnet pada roda.
- Ketika roda berhenti, nilai RPM menjadi 0; data yang belum tersedia tetap null.
- Kecepatan roda ditampilkan di dashboard dan tidak dipakai untuk mengklaim posisi kendaraan.

Hall effect tidak memberikan informasi posisi, jarak, atau identitas objek.

### Feature 5: Vehicle Control

Dashboard menyediakan kontrol dasar:

- Forward.
- Backward.
- Left.
- Right.
- Stop.

Kendali ini bersifat opsional sampai komunikasi dan hardware motor berhasil diuji.

Tambahkan mekanisme fail-safe agar kendaraan berhenti jika koneksi atau komunikasi kendali terputus.

### Feature 6: Device Connection Status

Dashboard menampilkan:

- Connected.
- Disconnected.
- Reconnecting.
- Last update timestamp.

Status koneksi tidak boleh hanya didasarkan pada keberadaan data lama. Gunakan heartbeat atau mekanisme timeout.

---

## 7. Digital Twin State Design

Digital Twin State merupakan representasi kondisi kendaraan yang digunakan oleh frontend.

Contoh struktur data awal:

```json
{
  "device_id": "mini-car-01",
  "timestamp": "2026-12-02T10:00:00Z",
  "connection": {
    "status": "connected"
  },
  "vehicle": {
    "status": "moving",
    "direction": "forward"
  },
  "sensors": {
    "ultrasonic": {
      "detected": true,
      "distance_cm": 15
    },
    "hall_effect": {
      "rpm": 0
    }
  }
}
```

Catatan:

- Timestamp harus berasal dari waktu pembacaan atau penerimaan data yang jelas.
- Nilai sensor harus memiliki validasi.
- Data yang tidak tersedia tidak boleh dianggap sebagai nilai nol.
- Frontend tidak boleh mengasumsikan bahwa data yang sudah kedaluwarsa masih merupakan kondisi aktual.
- Status sensor harus dibedakan dari status koneksi perangkat.

### State Management

Backend menjadi pengelola Digital Twin State.

Frontend hanya menggunakan state yang diterima dari backend untuk memperbarui tampilan.

Pisahkan setidaknya tiga jenis informasi:

1. Physical State: kondisi yang dilaporkan perangkat fisik.
2. Virtual State: kondisi visualisasi dan simulasi.
3. Connection State: kondisi komunikasi perangkat.

Jangan mencampurkan ketiganya dalam satu variabel status.

---

## 8. Application Architecture

Rancangan arsitektur:

```text
                  PHYSICAL LAYER
                        |
                 ESP8266 NodeMCU
                        |
               +--------+--------+
               |                 |
          HC-SR04        Hall effect
               |                 |
               +--------+--------+
                        |
                 Sensor Processing
                        |
                  MQTT Broker
                        |
                 BACKEND LAYER
                        |
                    FastAPI
                        |
               Digital Twin State
                        |
                WebSocket / API
                        |
                 FRONTEND LAYER
                        |
                   Vue 3 App
                        |
                  Three.js
                        |
               3D Digital Twin
```

### Separation of Concerns

Terapkan pemisahan tanggung jawab:

**Hardware Firmware**
- Sensor reading.
- Motor control.
- MQTT communication.

**Backend**
- Device communication.
- Payload validation.
- State management.
- Command handling.
- API dan WebSocket.

**Frontend**
- Dashboard.
- 3D rendering.
- Sensor visualization.
- User interaction.
- Vehicle control interface.

Logika pembacaan sensor tidak boleh ditempatkan di frontend.

Logika rendering 3D tidak boleh ditempatkan di backend.

---

## 9. Simulation and Physical Integration

Sistem sebaiknya mendukung dua sumber data.

### Simulation Mode

Digunakan untuk mengembangkan dan menguji frontend tanpa perangkat fisik.

Karakteristik:
- Menggunakan mock sensor data.
- Memiliki simulated vehicle state.
- Dapat menghasilkan event sensor secara manual atau otomatis.
- Tidak memerlukan koneksi ESP8266.

### Physical Mode

Digunakan ketika perangkat fisik sudah terintegrasi.

Karakteristik:
- Data berasal dari ESP8266.
- Sensor state berasal dari pembacaan aktual.
- Visualisasi mengikuti data aktual.
- Kontrol kendaraan dapat diaktifkan ketika perangkat terhubung.

Kedua mode harus menggunakan struktur Digital Twin State yang sama.

Perbedaan hanya terletak pada sumber data.

Simulation Mode tidak boleh dicampurkan dengan Physical Mode secara diam-diam. Tampilkan mode aktif pada dashboard agar sumber data selalu jelas.

---

## 10. Project Scope and Limitations

### In Scope

- Implementasi Digital Twin pada Mini Smart Car.
- Lingkungan virtual 3D sederhana.
- Integrasi ESP8266.
- Integrasi hall effect dan ultrasonic.
- Monitoring sensor secara real-time.
- Dynamic obstacle visualization.
- Wheel speed monitoring.
- Komunikasi MQTT.
- Dashboard monitoring.
- Simulation Mode.
- Physical Mode.
- Kontrol dasar kendaraan jika hardware mendukung.

### Out of Scope

Fitur berikut tidak menjadi target versi awal:

- SLAM (Simultaneous Localization and Mapping).
- Autonomous navigation.
- Computer vision object recognition.
- Object classification.
- 3D reconstruction lingkungan fisik.
- Physical-to-virtual coordinate mapping yang presisi.
- Pemetaan seluruh ruangan.
- Prediksi pergerakan objek.
- AI-based obstacle avoidance.
- Multi-vehicle synchronization.

### Important Technical Limitations

1. Hall effect hanya mengukur putaran roda; tidak memberikan jarak, koordinat, atau identitas objek.
2. Ultrasonic hanya memberikan estimasi jarak berdasarkan pantulan gelombang suara.
3. Tidak ada sensor yang dapat mengidentifikasi jenis objek secara akurat.
4. Posisi virtual kendaraan tidak otomatis merepresentasikan koordinat fisik kendaraan.
5. Visualisasi obstacle merupakan representasi hasil deteksi, bukan hasil rekonstruksi objek.
6. Digital Twin harus membedakan data aktual, data simulasi, dan data yang sudah kedaluwarsa.

---

## 11. Development Roadmap

Pengembangan dilakukan secara bertahap. Jangan mengimplementasikan seluruh komponen sekaligus.

### Phase 1: Project Foundation

Tujuan:
Menyiapkan fondasi frontend dan backend.

Task:
- Membuat struktur project.
- Setup Vue 3 + Vite + TypeScript.
- Setup Three.js.
- Setup FastAPI menggunakan uv.
- Membuat endpoint health check.
- Menentukan struktur Digital Twin State.
- Membuat mock data.

Acceptance Criteria:
- Frontend dapat dijalankan.
- Backend dapat dijalankan.
- Frontend dapat menerima data dari backend.
- Struktur data memiliki dokumentasi.

### Phase 2: 3D Environment

Tujuan:
Membangun lingkungan virtual.

Task:
- Membuat ground plane.
- Membuat model kendaraan sederhana.
- Menambahkan kamera dan lighting.
- Menambahkan visualisasi sensor.
- Membuat indikator obstacle.

Acceptance Criteria:
- Lingkungan 3D dapat dirender.
- Kendaraan virtual terlihat.
- Indikator dapat muncul berdasarkan mock sensor data.
- Visualisasi dapat berubah tanpa reload halaman.

### Phase 3: Sensor Simulation

Tujuan:
Menguji perilaku Digital Twin tanpa hardware.

Task:
- Membuat mock ultrasonic data.
- Membuat mock hall effect data (RPM).
- Membuat simulasi perubahan jarak.
- Membuat simulasi perubahan RPM roda.
- Menghubungkan mock data ke Digital Twin State.

Acceptance Criteria:
- Sensor simulation dapat dijalankan.
- Indikator visual berubah berdasarkan state.
- Data sensor dapat diperbarui secara real-time.
- Tidak ada ketergantungan pada ESP8266.

### Phase 4: Hardware Integration

Tujuan:
Menghubungkan perangkat fisik dengan backend.

Task:
- Menyiapkan firmware ESP8266.
- Mengintegrasikan HC-SR04.
- Mengintegrasikan hall effect sensor.
- Menyiapkan MQTT broker.
- Mengirim telemetry.
- Menguji komunikasi dengan backend.

Acceptance Criteria:
- ESP8266 dapat terhubung ke broker.
- Data sensor dapat diterima backend.
- Data yang diterima tervalidasi.
- Koneksi perangkat dapat dipantau.

### Phase 5: Digital Twin Synchronization

Tujuan:
Mengintegrasikan data aktual dengan visualisasi 3D.

Task:
- Menghubungkan backend dengan frontend.
- Menggunakan WebSocket untuk state updates.
- Memperbarui visualisasi berdasarkan sensor aktual.
- Mengimplementasikan connection timeout.
- Menambahkan indikator data stale.

Acceptance Criteria:
- Pembacaan sensor aktual terlihat di dashboard.
- Indikator obstacle mengikuti pembacaan ultrasonic.
- Nilai RPM mengikuti pembacaan hall effect.
- Dashboard memperlihatkan kondisi koneksi yang benar.

### Phase 6: Vehicle Control

Tujuan:
Mengimplementasikan kontrol dasar kendaraan.

Task:
- Integrasi motor driver.
- Membuat command handler.
- Mengirim perintah dari frontend.
- Menerima dan mengeksekusi perintah pada ESP8266.
- Mengimplementasikan stop command dan fail-safe.

Acceptance Criteria:
- Kendaraan dapat dikendalikan melalui dashboard.
- Perintah stop dapat dijalankan.
- Kendaraan berhenti ketika koneksi kendali mengalami timeout.

### Phase 7: Testing and Presentation

Tujuan:
Memastikan sistem stabil dan siap didemonstrasikan.

Task:
- Menguji Simulation Mode.
- Menguji Physical Mode.
- Menguji pembaruan data sensor.
- Menguji kondisi sensor aktif dan tidak aktif.
- Menguji koneksi terputus.
- Menyiapkan skenario demonstrasi.
- Mendokumentasikan keterbatasan sistem.

---

## 12. Suggested Project Structure

Struktur berikut merupakan rancangan awal. Agent boleh menyempurnakan detail internalnya selama tanggung jawab tiap bagian tetap terpisah.

```text
digital-twin-mini-car/
│
├── PROJECT.md
├── README.md
├── .gitignore
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── views/
│   │   ├── composables/
│   │   ├── services/
│   │   ├── stores/
│   │   ├── types/
│   │   └── three/
│   │       ├── scene/
│   │       ├── objects/
│   │       ├── sensors/
│   │       └── visualization/
│   ├── package.json
│   └── vite.config.ts
│
├── backend/
│   ├── src/
│   │   └── app/
│   │       ├── api/
│   │       ├── core/
│   │       ├── schemas/
│   │       ├── services/
│   │       ├── mqtt/
│   │       └── state/
│   └── pyproject.toml
│
├── firmware/
│   ├── src/
│   ├── include/
│   └── platformio.ini
│
└── infrastructure/
    └── mosquitto/
        └── mosquitto.conf
```

Catatan:
- Firmware dapat menggunakan Arduino framework untuk ESP8266.
- Jika menggunakan Arduino CLI, struktur firmware dapat disesuaikan tanpa harus menggunakan PlatformIO.
- Jangan membuat folder atau modul yang belum memiliki kebutuhan implementasi nyata.

---

## 13. Coding Agent Instructions

AI coding agent harus mengikuti aturan berikut selama pengembangan.

### General Rules

1. Baca PROJECT.md sebelum melakukan perubahan.
2. Jangan memperluas scope tanpa alasan teknis yang jelas.
3. Prioritaskan implementasi minimal yang dapat diuji.
4. Gunakan separation of concerns.
5. Hindari overengineering dan abstraksi yang belum diperlukan.
6. Jangan membuat fitur hanya untuk mempercantik arsitektur.
7. Dokumentasikan keputusan teknis yang berpengaruh pada arsitektur.
8. Pastikan frontend dan backend menggunakan kontrak data yang konsisten.
9. Jangan menganggap data sensor sebagai posisi objek absolut.
10. Jangan mengklaim bahwa objek virtual merupakan rekonstruksi objek fisik.

### Development Rules

1. Implementasikan satu phase pada satu waktu.
2. Jangan langsung mengimplementasikan seluruh roadmap.
3. Sebelum membuat modul baru, periksa apakah fungsinya dapat ditangani oleh modul yang sudah ada.
4. Buat mock data sebelum integrasi hardware.
5. Pastikan setiap fitur memiliki acceptance criteria yang dapat diuji.
6. Jangan mengganti teknologi utama tanpa persetujuan.
7. Gunakan dependency yang benar-benar dibutuhkan.
8. Berikan penjelasan singkat mengenai file yang dibuat atau diubah.
9. Jalankan test atau pemeriksaan yang relevan setelah implementasi.
10. Jangan menghapus fitur yang sudah berjalan tanpa alasan dan konfirmasi.

### Priority

Prioritas pengembangan:

1. Fondasi frontend dan backend.
2. Lingkungan 3D.
3. Digital Twin State.
4. Mock sensor simulation.
5. Integrasi hardware.
6. Real-time synchronization.
7. Vehicle control.
8. Testing dan penyempurnaan.

**Mulai dari Phase 1. Jangan melanjutkan ke phase berikutnya sebelum acceptance criteria phase saat ini terpenuhi atau ada keputusan eksplisit untuk melanjutkan.**

---

## 14. Definition of Done

Proyek versi awal dianggap berhasil ketika:

- Aplikasi dapat menampilkan lingkungan 3D.
- Model kendaraan virtual dapat ditampilkan.
- ESP8266 dapat mengirimkan data sensor ke backend.
- Backend dapat mengelola Digital Twin State.
- Frontend dapat menerima pembaruan data secara real-time.
- Informasi ultrasonic dapat divisualisasikan.
- Informasi kecepatan roda (hall effect) dapat divisualisasikan.
- Indikator virtual berubah mengikuti kondisi sensor.
- Simulation Mode dan Physical Mode dapat dibedakan.
- Sistem dapat menunjukkan status koneksi perangkat.

Kontrol kendaraan merupakan fitur lanjutan yang diselesaikan setelah monitoring dan sinkronisasi data berfungsi dengan stabil.

---

## 15. Final Design Principle

Prinsip utama proyek ini adalah:

**The physical device provides real-world data, while the digital twin maintains a virtual representation of the device's observable state.**

Lingkungan 3D tidak harus menjadi replika lingkungan fisik. Sistem tidak bertujuan merekonstruksi seluruh dunia nyata, tetapi merepresentasikan kondisi kendaraan dan informasi lingkungan yang dapat diperoleh melalui sensor yang tersedia.

Fokus utama adalah integrasi IoT, real-time data synchronization, sensor-based visualization, dan implementasi konsep Digital Twin yang dapat diuji serta dipertanggungjawabkan secara teknis.
