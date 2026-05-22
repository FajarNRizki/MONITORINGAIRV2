# Design Document

## Overview

Aplikasi **Water Quality Monitoring** adalah aplikasi web single-page berbasis TypeScript yang memantau kualitas air secara real-time menggunakan Firebase sebagai backend. Untuk rilis pertama, aplikasi berfokus pada parameter pH, tetapi arsitektur dirancang secara eksplisit agar dapat diperluas ke parameter lain (TDS, Turbidity, DO, Suhu) tanpa perubahan besar pada kode.

### Tujuan Desain

1. **Real-time responsiveness**: Menampilkan perubahan data sensor dalam ≤3 detik menggunakan Firebase Realtime Database listener.
2. **Extensibility**: Arsitektur berbasis konfigurasi (config-driven) sehingga menambah sensor baru hanya memerlukan penambahan entry konfigurasi, bukan perubahan kode.
3. **Resiliency**: Penanganan koneksi yang hilang, retry dengan exponential backoff, dan fallback UI untuk mempertahankan pengalaman pengguna saat jaringan bermasalah.
4. **Correctness**: Logika klasifikasi, perhitungan statistik, dan validasi rentang harus bisa diverifikasi secara formal melalui property-based testing.
5. **Responsive**: Mendukung layar 320px–1920px dengan pendekatan mobile-first menggunakan Tailwind CSS.

### Prinsip Desain

- **Separation of concerns**: Layer presentasi (UI) terpisah dari layer service (akses data) dan layer domain (logika klasifikasi/statistik).
- **Config-driven UI**: Dashboard merender kartu monitoring berdasarkan konfigurasi sensor dari Firebase, bukan hard-coded.
- **Fail fast, recover gracefully**: Validasi di sisi klien sebelum write, retry otomatis untuk transient failures, notifikasi jelas untuk kegagalan permanen.
- **Pure domain logic**: Semua logika klasifikasi, perhitungan statistik, dan validasi dibuat sebagai fungsi murni agar mudah diuji dengan property-based testing.

### Stack Teknologi

| Layer | Teknologi |
|-------|-----------|
| Bahasa | TypeScript (strict mode) |
| Build tool | Vite |
| Styling | Tailwind CSS |
| UI framework | React 18 (dengan React Router v6) |
| Backend | Firebase Authentication + Firebase Realtime Database |
| Charting | Chart.js via react-chartjs-2 |
| State management | React Context + custom hooks (tanpa Redux) |
| Testing | Vitest + fast-check (property-based testing) + React Testing Library |
| Firebase Project | `monitoringair-a90b3` |

## Architecture

### Arsitektur Sistem (High-Level)

```mermaid
flowchart TB
    subgraph Device["Perangkat Sensor"]
        S1[pH Sensor]
        S2[TDS Sensor - future]
        S3[Turbidity Sensor - future]
    end

    subgraph Firebase["Firebase (monitoringair-a90b3)"]
        Auth[Firebase Authentication]
        RTDB[(Realtime Database)]
    end

    subgraph WebApp["Web App (TypeScript + React)"]
        subgraph UI["UI Layer"]
            LoginPage[Login/Register Page]
            Dashboard[Dashboard Page]
            Stats[Statistics Page]
            Settings[Settings Page]
        end
        subgraph Service["Service Layer"]
            AuthSvc[AuthService]
            SensorSvc[SensorService]
            ConfigSvc[ConfigService]
        end
        subgraph Domain["Domain Layer"]
            Classifier[Classification Engine]
            StatsEngine[Statistics Engine]
            Validator[Validators]
        end
    end

    Browser[User Browser]

    S1 -->|write| RTDB
    S2 -.->|write| RTDB
    S3 -.->|write| RTDB

    Browser --> UI
    UI --> Service
    Service --> Domain
    AuthSvc <-->|signIn/signOut/onAuthStateChanged| Auth
    SensorSvc <-->|onValue listener / set / push| RTDB
    ConfigSvc <-->|onValue listener / set| RTDB
```

### Arsitektur Layer (Klien)

```mermaid
flowchart LR
    Pages[Pages] --> Hooks[Custom Hooks]
    Hooks --> Services[Services]
    Services --> Firebase[Firebase SDK]
    Pages --> Components[Shared Components]
    Hooks --> Domain[Domain Logic]
    Components --> Domain
```

**Aturan dependensi** (penting untuk testability):

- **Domain Layer** (pure functions): tidak boleh mengimpor apa pun dari Service, Hook, atau UI.
- **Service Layer**: hanya mengimpor Firebase SDK dan Domain.
- **Hook Layer**: mengimpor Service dan Domain.
- **UI Layer**: mengimpor Hook, Domain (untuk formatting), dan Components.

Aturan ini memastikan Domain Layer bisa diuji dengan property-based testing tanpa dependensi Firebase.

### Alur Data Real-Time

```mermaid
sequenceDiagram
    participant Sensor as pH Sensor
    participant RTDB as Firebase RTDB
    participant Hook as useSensorReading()
    participant Dashboard as Dashboard UI

    Sensor->>RTDB: write reading (sensorType, value, timestamp)
    RTDB-->>Hook: onValue callback
    Hook->>Hook: apply classification
    Hook-->>Dashboard: setState({ value, label, ts })
    Dashboard->>Dashboard: re-render card (<3s)

    loop setiap 1 detik
        Hook->>Hook: cek (now - lastTs) > 60_000
        alt > 60s tanpa data baru
            Hook-->>Dashboard: status = "offline"
        end
    end
```

### Alur Autentikasi & Routing

```mermaid
stateDiagram-v2
    [*] --> CheckAuth
    CheckAuth --> LoggedOut: no session / expired (>7d)
    CheckAuth --> LoggedIn: valid session

    LoggedOut --> Login
    Login --> Registering: klik "daftar"
    Registering --> Login: klik "sudah punya akun"
    Login --> LoggedIn: kredensial valid
    Registering --> LoggedIn: registrasi berhasil

    LoggedIn --> Dashboard
    LoggedIn --> Statistics
    LoggedIn --> Settings
    Dashboard --> LoggedOut: klik logout
    Statistics --> LoggedOut: klik logout
    Settings --> LoggedOut: klik logout
```

### Strategi Routing

Menggunakan React Router v6 dengan pola **route guard** berbasis komponen `<ProtectedRoute>`.

| Path | Akses | Komponen |
|------|-------|----------|
| `/login` | Publik (redirect ke `/` jika sudah login) | `LoginPage` |
| `/register` | Publik (redirect ke `/` jika sudah login) | `RegisterPage` |
| `/` | Auth required | `DashboardPage` |
| `/statistics` | Auth required | `StatisticsPage` |
| `/settings` | Auth required | `SettingsPage` |
| `*` | — | `NotFoundPage` (redirect ke `/`) |

```mermaid
flowchart TB
    Request[Request route] --> Guard{ProtectedRoute?}
    Guard -->|yes| CheckSession{Session valid & < 7 hari?}
    Guard -->|no| Render[Render route]
    CheckSession -->|yes| Render
    CheckSession -->|no| Redirect[Redirect ke /login]
```

## Components and Interfaces

### Struktur Folder

```
src/
├── main.tsx                      # entry point
├── App.tsx                       # root + router
├── firebase/
│   └── config.ts                 # init Firebase app, auth, rtdb
├── domain/                       # pure functions (no Firebase import!)
│   ├── classification.ts         # klasifikasi pH
│   ├── statistics.ts             # avg/min/max/distribution
│   ├── validation.ts             # validasi range, password, email
│   └── formatting.ts             # format timestamp, angka
├── services/                     # akses Firebase
│   ├── AuthService.ts
│   ├── SensorService.ts
│   ├── ConfigService.ts
│   └── retry.ts                  # exponential backoff helper
├── hooks/
│   ├── useAuth.ts
│   ├── useSensorReading.ts
│   ├── useSensorHistory.ts
│   ├── useSensorConfig.ts
│   └── useConnectionStatus.ts
├── contexts/
│   ├── AuthContext.tsx
│   └── ConfigContext.tsx
├── components/                   # shared UI
│   ├── layout/
│   │   ├── AppShell.tsx          # navbar + sidebar + outlet
│   │   ├── Navbar.tsx
│   │   └── HamburgerMenu.tsx
│   ├── sensor/
│   │   ├── SensorCard.tsx        # generic card, config-driven
│   │   ├── SensorValueDisplay.tsx
│   │   └── ClassificationBadge.tsx
│   ├── common/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── ErrorBanner.tsx
│   │   ├── OfflineIndicator.tsx
│   │   └── LoadingSpinner.tsx
│   └── charts/
│       └── PhLineChart.tsx
├── pages/
│   ├── LoginPage.tsx
│   ├── RegisterPage.tsx
│   ├── DashboardPage.tsx
│   ├── StatisticsPage.tsx
│   ├── SettingsPage.tsx
│   └── NotFoundPage.tsx
└── types/
    ├── sensor.ts                 # SensorReading, SensorConfig, etc.
    └── classification.ts         # ClassificationRange, ClassificationLabel
```

### Service Layer

#### AuthService

```typescript
export interface AuthService {
  signIn(email: string, password: string): Promise<User>;
  signUp(email: string, password: string): Promise<User>;
  signOut(): Promise<void>;
  onAuthStateChanged(cb: (user: User | null) => void): Unsubscribe;
  getCurrentUser(): User | null;
}
```

Implementasi membungkus `firebase/auth`. Persistence di-set ke `browserLocalPersistence` agar session tetap aktif 7 hari (Firebase default ID token TTL 1 jam, refresh token tanpa expiry; kita enforce batas 7 hari di klien dengan menyimpan `lastLoginAt` di localStorage dan memanggil `signOut()` jika sudah lewat).

#### SensorService

```typescript
export interface SensorService {
  // Subscribe ke reading terbaru per sensor type
  subscribeLatest(sensorType: string, cb: (r: SensorReading | null) => void): Unsubscribe;

  // Ambil history dalam rentang waktu
  getHistory(sensorType: string, fromTs: number, toTs: number): Promise<SensorReading[]>;

  // Tulis reading (dengan retry + validasi)
  writeReading(reading: SensorReadingInput): Promise<void>;

  // Subscribe ke status koneksi Firebase
  subscribeConnection(cb: (connected: boolean) => void): Unsubscribe;
}
```

#### ConfigService

```typescript
export interface ConfigService {
  // Subscribe ke seluruh konfigurasi sensor
  subscribeSensorConfigs(cb: (configs: Record<string, SensorConfig>) => void): Unsubscribe;

  // Subscribe ke classification setting per sensor type
  subscribeClassification(sensorType: string, cb: (c: ClassificationSetting) => void): Unsubscribe;

  // Simpan classification baru (dengan validasi)
  saveClassification(sensorType: string, setting: ClassificationSetting): Promise<void>;

  // Dapatkan default classification (untuk sensor baru / reset)
  getDefaultClassification(sensorType: string): ClassificationSetting;
}
```

### Custom Hooks

| Hook | Tanggung jawab |
|------|----------------|
| `useAuth()` | Expose `user`, `signIn`, `signUp`, `signOut`, `loading` |
| `useSensorReading(sensorType)` | Return `{ reading, status: 'online'\|'offline'\|'no-data', classification }` |
| `useSensorHistory(sensorType, range)` | Fetch & cache history, return `{ data, loading, error, refetch }` |
| `useSensorConfig(sensorType?)` | Return single atau semua konfigurasi sensor |
| `useConnectionStatus()` | Subscribe ke `.info/connected` Firebase, return `boolean` |
| `usePagination<T>(items, pageSize)` | Helper pagination generic untuk history table |

### Komponen Kunci

#### `<SensorCard>` (generic, config-driven)

```typescript
interface SensorCardProps {
  config: SensorConfig;                 // dari ConfigService
  reading: SensorReading | null;        // dari SensorService
  classification: ClassificationSetting; // dari ConfigService
  status: 'online' | 'offline' | 'no-data' | 'config-incomplete';
}
```

Komponen ini adalah inti dari extensibility: satu komponen merender kartu apapun (pH, TDS, Turbidity, DO, Suhu) berdasarkan `config`. Dashboard tinggal melakukan `configs.map(c => <SensorCard config={c} ... />)`.

#### `<ClassificationBadge>`

Menampilkan label + warna berdasarkan hasil klasifikasi. Warna dipetakan dari field `color` pada `ClassificationRange` (disimpan di Firebase agar editable), bukan hard-coded.

#### `<PhLineChart>`

Wrapper Chart.js dengan time-scale x-axis, menerima props `data: SensorReading[]` dan `range: '24h' | '7d' | '30d'`.

## Data Models

### TypeScript Types

```typescript
// types/sensor.ts
export interface SensorReading {
  sensorType: string;      // 'ph', 'tds', 'turbidity', 'do', 'temperature'
  value: number;
  unit: string;            // 'pH', 'ppm', 'NTU', 'mg/L', '°C'
  timestamp: number;       // Unix epoch ms (UTC)
  deviceId: string;        // id perangkat sensor fisik
}

export type SensorReadingInput = Omit<SensorReading, 'timestamp'> & {
  timestamp?: number;      // default: Date.now()
};

export interface SensorConfig {
  sensorType: string;
  name: string;            // "pH", "Total Dissolved Solids"
  unit: string;
  minValue: number;
  maxValue: number;
  decimalPlaces: number;   // default 1
  enabled: boolean;        // untuk toggle on/off tanpa hapus
}

// types/classification.ts
export interface ClassificationRange {
  label: string;           // "Normal", "Asam", dll
  min: number;             // inklusif
  max: number;             // eksklusif, kecuali range terakhir
  color: string;           // hex atau Tailwind token (e.g. "bg-green-500")
}

export interface ClassificationSetting {
  sensorType: string;
  ranges: ClassificationRange[]; // minimal 2, terurut naik, continuous
}
```

### Skema Firebase Realtime Database

```
monitoringair-a90b3/
├── readings/
│   └── {sensorType}/                 # 'ph', 'tds', ...
│       └── {pushId}/                 # auto-generated chronological id
│           ├── sensorType: string
│           ├── value: number
│           ├── unit: string
│           ├── timestamp: number      # Unix epoch ms UTC
│           └── deviceId: string
├── latest/
│   └── {sensorType}/                 # snapshot reading terakhir (denormalized)
│       ├── sensorType
│       ├── value
│       ├── unit
│       ├── timestamp
│       └── deviceId
├── sensorConfigs/
│   └── {sensorType}/
│       ├── sensorType
│       ├── name
│       ├── unit
│       ├── minValue
│       ├── maxValue
│       ├── decimalPlaces
│       └── enabled
└── classifications/
    └── {sensorType}/
        ├── sensorType
        └── ranges/
            └── {index}/              # 0, 1, 2, ...
                ├── label
                ├── min
                ├── max
                └── color
```

**Rationale penting:**

- **`readings/` vs `latest/`**: `readings/` menyimpan seluruh history (append-only), `latest/` adalah denormalized copy dari reading terakhir untuk memberi dashboard akses O(1) tanpa query `limitToLast(1)` berulang. Sensor firmware/client bertanggung jawab menulis ke keduanya dalam satu `update({...})` multi-path untuk menjaga konsistensi atomik.
- **`{sensorType}` sebagai top-level key**: memenuhi AC 5.5 (organize by sensor type) dan memungkinkan query per-sensor independen dengan index pada `timestamp`.
- **Push ID**: Firebase push ID sudah time-ordered secara leksikografis, memudahkan query `orderByKey` sebagai alternatif `orderByChild('timestamp')` yang lebih cepat untuk rentang waktu.

### Default Classification pH

| Label | Min | Max | Color (Tailwind) |
|-------|-----|-----|------------------|
| Sangat Asam | 0 | 3 | `bg-red-700` |
| Asam | 3 | 6 | `bg-orange-500` |
| Normal | 6 | 8 | `bg-green-500` |
| Basa | 8 | 11 | `bg-blue-500` |
| Sangat Basa | 11 | 14 (inklusif) | `bg-purple-700` |

### Firebase Indexes (`.indexOn`)

```json
{
  "rules": {
    "readings": {
      "$sensorType": {
        ".indexOn": ["timestamp"]
      }
    }
  }
}
```

## UI/UX Design Per Halaman

### LoginPage (`/login`)

- Form: Email, Password, button "Masuk", link "Belum punya akun? Daftar".
- Validasi sisi klien: format email, password non-empty.
- State: `idle | submitting | error`.
- Error message generic untuk kredensial salah (tidak mengungkap field spesifik — AC 1.3).
- Layout: centered card, max-w-md, responsive.

### RegisterPage (`/register`)

- Form: Email, Password, Confirm Password.
- Validasi password: min 8 char, minimal 1 huruf + 1 angka (AC 1.4).
- Inline validation indicator ("✓ 8+ karakter", "✓ huruf", "✓ angka").
- Preserve email pada error (AC 1.5).

### DashboardPage (`/`)

Layout (desktop):

```
┌─────────────────────────────────────────────┐
│ Navbar [Logo] [Dashboard] [Stats] [Settings]│
├─────────────────────────────────────────────┤
│ [Connection Status Banner (jika error)]     │
├─────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │   pH     │  │  TDS*    │  │ Turb.*   │   │
│  │   7.0    │  │  (future)│  │ (future) │   │
│  │  Normal  │  │          │  │          │   │
│  │ 14:32:05 │  │          │  │          │   │
│  └──────────┘  └──────────┘  └──────────┘   │
└─────────────────────────────────────────────┘
```

Layout (mobile <768px): single column, hamburger nav, card stack.

Tiap `<SensorCard>`:
- Nama sensor + unit
- Nilai besar (text-5xl) dengan warna dari classification
- Badge klasifikasi
- Timestamp format `DD/MM/YYYY HH:mm:ss` (timezone lokal — AC 2.3)
- Status indicator: hijau (online), abu (offline >60s), kuning (no-data)

### StatisticsPage (`/statistics`)

Layout:

```
┌─────────────────────────────────────────────┐
│ [Range selector: 24 jam | 7 hari | 30 hari] │
├─────────────────────────────────────────────┤
│ ┌─────────────┐ ┌──────────────────────────┐│
│ │ Line Chart  │ │ Avg: 7.1                 ││
│ │ (pH vs time)│ │ Min: 6.2                 ││
│ │             │ │ Max: 8.4                 ││
│ └─────────────┘ │ Total readings: 2,847    ││
│                 └──────────────────────────┘│
├─────────────────────────────────────────────┤
│ Distribusi Klasifikasi                      │
│ Sangat Asam: 0.0%  Asam: 12.3%  Normal: ... │
├─────────────────────────────────────────────┤
│ History Table                                │
│ [Timestamp][pH][Classification]              │
│  ...                                         │
│ [Page 1 of 143] [< Prev] [Next >]           │
└─────────────────────────────────────────────┘
```

Range default: 24 jam (AC 4.1). Pagination 20/page (AC 4.5). Empty state jika tidak ada data (AC 4.7). Retry button jika gagal load (AC 4.8).

### SettingsPage (`/settings`)

Tab per sensor type (pH aktif, sensor lain disabled jika belum di-configure).

Klasifikasi pH:
- Tabel editable: Label | Min | Max | Color | [Remove]
- Button "Tambah kategori" dan "Reset ke default".
- Inline validation: tampil pesan error jika gap/overlap/kurang dari 2 kategori (AC 3.2, 3.3).
- Button "Simpan" hanya aktif jika validasi passed.
- Setelah save sukses → toast success, Dashboard otomatis update dalam ≤2 detik lewat listener (AC 3.6).

## Extensibility Design

### Menambahkan Sensor Baru (e.g., TDS)

Alur untuk menambah sensor TDS:

1. **Tambah entry di `sensorConfigs/tds`** (via Settings UI atau admin tool):
   ```json
   {
     "sensorType": "tds",
     "name": "Total Dissolved Solids",
     "unit": "ppm",
     "minValue": 0,
     "maxValue": 2000,
     "decimalPlaces": 0,
     "enabled": true
   }
   ```

2. **Tambah entry di `classifications/tds`** dengan ranges sesuai standar TDS.

3. **Tidak perlu perubahan kode**: Dashboard otomatis merender `<SensorCard>` untuk TDS berdasarkan iterasi atas `sensorConfigs`. Firmware sensor TDS tinggal menulis ke `readings/tds/{pushId}` dan `latest/tds`.

### Kontrak Config-Driven Rendering

`DashboardPage` mengimplementasikan:

```typescript
const { configs } = useSensorConfig();
const enabledConfigs = Object.values(configs).filter(c => c.enabled);

return (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {enabledConfigs.map(config => (
      <SensorCardContainer key={config.sensorType} config={config} />
    ))}
  </div>
);
```

`SensorCardContainer` (bukan komponen di atas) menggabungkan hooks `useSensorReading(config.sensorType)` + `useSensorConfig(config.sensorType)` untuk classification, lalu mengirim ke `<SensorCard>` generic. Tidak ada switch-case per sensor type.

### Invariant Extensibility

- Tidak ada hard-coded `'ph'` string di Domain atau UI Layer.
- Semua unit ditampilkan dari `config.unit`, bukan literal.
- Semua rentang validasi dari `config.minValue`/`config.maxValue`.
- Konsekuensi: menambah 5+ sensor type hanya memerlukan penambahan data, memenuhi AC 5.4.

## Error Handling

### Kategori Error dan Strategi

| Kategori | Contoh | Strategi |
|----------|--------|----------|
| Validation error (klien) | Password kurang dari 8 char; range klasifikasi overlap | Inline message di form, cegah submit |
| Auth error | Login gagal, email sudah terdaftar | Toast/banner dengan pesan generik (tanpa mengungkap field mana yang salah — AC 1.3) |
| Transient network error | Write sensor reading gagal timeout | Retry 3× dengan exponential backoff 1s/2s/4s (AC 7.6) |
| Permanent write failure | Setelah 3 retry masih gagal | Toast error + discard (AC 7.7) |
| Connection loss | Firebase `.info/connected` = false | Banner "Koneksi terputus" dalam ≤5s (AC 2.6) |
| Reconnection | `.info/connected` kembali true | Dismiss banner, resume updates ≤5s (AC 2.9) |
| Sensor offline (no new data) | `Date.now() - latest.timestamp > 60000` | Status indicator "offline", tetap tampilkan data lama (AC 2.5) |
| No data | Belum ada reading | Placeholder "Tidak ada data" (AC 2.8) |
| Invalid config | Config kehilangan field required | Card tidak dirender + indicator "konfigurasi tidak lengkap" (AC 5.6) |

### Retry Helper (`services/retry.ts`)

```typescript
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 3,
  baseDelayMs = 1000,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      if (attempt === maxAttempts - 1) break;
      const delay = baseDelayMs * Math.pow(2, attempt); // 1s, 2s, 4s
      await sleep(delay);
    }
  }
  throw lastError;
}
```

Total waktu maksimum: 1s + 2s + 4s = **7 detik** sebelum menyerah (plus durasi operasi), sesuai AC 7.6.

### Security Rules (Firebase)

```json
{
  "rules": {
    ".read": "auth != null",
    ".write": "auth != null",
    "readings": {
      "$sensorType": {
        ".indexOn": ["timestamp"],
        "$pushId": {
          ".validate": "newData.hasChildren(['sensorType', 'value', 'unit', 'timestamp', 'deviceId'])",
          "value": { ".validate": "newData.isNumber()" },
          "timestamp": { ".validate": "newData.isNumber() && newData.val() > 0" },
          "sensorType": { ".validate": "newData.isString() && newData.val() === $sensorType" }
        }
      }
    },
    "latest": {
      "$sensorType": {
        ".validate": "newData.hasChildren(['value', 'timestamp'])"
      }
    },
    "sensorConfigs": {
      "$sensorType": {
        ".validate": "newData.hasChildren(['name', 'unit', 'minValue', 'maxValue'])"
      }
    },
    "classifications": {
      "$sensorType": {}
    }
  }
}
```

Poin penting:
- Root-level `.read`/`.write` mengharuskan `auth != null` (AC 7.5).
- Validasi schema di server side memberi defense-in-depth (klien juga memvalidasi di `SensorService.writeReading`).
- Validasi **range value per sensor** dilakukan di klien (karena rules tidak bisa membaca node `sensorConfigs` dengan mudah tanpa kompleksitas besar); jika diperlukan server-side range check, dapat ditambahkan rule yang membaca `root.child('sensorConfigs/' + $sensorType)`.

## Correctness Pre-Work

