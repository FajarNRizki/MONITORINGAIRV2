# Requirements Document

## Introduction

Aplikasi web monitoring kualitas air yang memungkinkan pengguna memantau parameter pH air secara real-time melalui sensor. Sistem menyediakan dashboard monitoring, klasifikasi tingkat pH, statistik lengkap, serta autentikasi pengguna. Aplikasi dibangun menggunakan TypeScript dengan Tailwind CSS dan Firebase sebagai backend. Arsitektur dirancang agar dapat diperluas untuk mendukung sensor tambahan (TDS, Turbidity, DO, Suhu) di masa mendatang.

## Glossary

- **Web_App**: Aplikasi web monitoring kualitas air yang dibangun dengan TypeScript dan Tailwind CSS
- **Auth_System**: Sistem autentikasi berbasis Firebase Authentication untuk mengelola akses pengguna
- **Dashboard**: Halaman utama yang menampilkan data monitoring pH secara real-time
- **pH_Sensor**: Sensor fisik yang mengukur tingkat keasaman air dan mengirim data ke Firebase
- **pH_Level**: Klasifikasi tingkat pH air berdasarkan nilai numerik (0-14)
- **Classification_Setting**: Konfigurasi rentang nilai pH beserta label klasifikasinya (Normal, Asam, Basa, dll.)
- **Statistics_Module**: Modul yang menampilkan data statistik berupa grafik, riwayat, dan rata-rata pengukuran
- **Firebase_DB**: Firebase Realtime Database/Firestore yang menyimpan data sensor dan konfigurasi
- **Sensor_Data**: Data pengukuran dari sensor yang mencakup nilai, timestamp, dan identitas sensor
- **User**: Pengguna yang telah terautentikasi dan memiliki akses ke dashboard monitoring

## Requirements

### Requirement 1: User Authentication

**User Story:** Sebagai pengguna, saya ingin login ke aplikasi web, sehingga saya dapat mengakses dashboard monitoring dengan aman.

#### Acceptance Criteria

1. WHEN a user navigates to the Web_App without authentication, THE Auth_System SHALL redirect the user to the login page within 1 second
2. WHEN a user submits valid credentials on the login page, THE Auth_System SHALL authenticate the user via Firebase Authentication and redirect to the Dashboard within 3 seconds
3. WHEN a user submits invalid credentials, THE Auth_System SHALL display an error message indicating authentication failure without revealing whether the email or password was incorrect
4. WHEN a new user submits a registration form with a valid email format and a password of at least 8 characters containing at least one letter and one number, THE Auth_System SHALL create a new account in Firebase Authentication and redirect the user to the Dashboard
5. IF a new user submits a registration form with an email that is already registered or a password that does not meet the minimum requirements, THEN THE Auth_System SHALL display an error message indicating the specific validation failure and preserve the entered email in the form
6. WHEN a user clicks the logout button, THE Auth_System SHALL terminate the session and redirect to the login page
7. WHILE a user session is active, THE Auth_System SHALL maintain the authentication state across page refreshes for up to 7 days since last login, after which THE Auth_System SHALL require re-authentication

### Requirement 2: Real-Time pH Monitoring Dashboard

**User Story:** Sebagai pengguna, saya ingin melihat data pH air secara real-time di dashboard, sehingga saya dapat memantau kondisi air saat ini.

#### Acceptance Criteria

1. WHEN new Sensor_Data is written to Firebase_DB, THE Dashboard SHALL display the updated pH value within 3 seconds
2. THE Dashboard SHALL display the current pH value with one decimal precision (e.g., "7.0", "6.5") within the range 0.0 to 14.0
3. THE Dashboard SHALL display the timestamp of the last received Sensor_Data reading in the format "DD/MM/YYYY HH:mm:ss" using the user's local timezone
4. THE Dashboard SHALL display a visual indicator (color-coded) corresponding to the current pH_Level classification as defined in Classification_Setting
5. WHILE the pH_Sensor is not sending data for more than 60 seconds, THE Dashboard SHALL display a "sensor offline" status indicator and retain the last received pH value and timestamp on screen
6. IF the connection to Firebase_DB is lost, THEN THE Dashboard SHALL display a connection error notification to the User within 5 seconds of detecting the disconnection
7. WHEN the Dashboard is loaded and Sensor_Data exists in Firebase_DB, THE Dashboard SHALL display the most recent Sensor_Data reading within 3 seconds of page load
8. IF the Dashboard is loaded and no Sensor_Data exists in Firebase_DB for the configured sensor, THEN THE Dashboard SHALL display a "no data available" placeholder instead of pH value and classification
9. WHEN the connection to Firebase_DB is restored after a disconnection, THE Dashboard SHALL dismiss the connection error notification and resume displaying real-time Sensor_Data updates within 5 seconds

### Requirement 3: pH Level Classification Settings

**User Story:** Sebagai pengguna, saya ingin mengatur klasifikasi tingkat pH, sehingga saya dapat menentukan rentang nilai yang dianggap normal, asam, atau basa sesuai kebutuhan.

#### Acceptance Criteria

1. THE Web_App SHALL provide default Classification_Setting with the following categories: Sangat Asam (0–3), Asam (3–6), Normal (6–8), Basa (8–11), Sangat Basa (11–14), where each category's lower bound is inclusive and upper bound is exclusive, except the last category whose upper bound (14) is inclusive
2. WHEN a User modifies a Classification_Setting range, THE Web_App SHALL validate that ranges do not overlap, cover the full 0–14 pH scale continuously, contain at least 2 categories, and that each boundary value uses at most one decimal place
3. IF Classification_Setting validation fails, THEN THE Web_App SHALL display an error message indicating which validation rule was violated and SHALL NOT persist the changes
4. WHEN a User saves updated Classification_Setting values, THE Web_App SHALL persist the changes to Firebase_DB
5. IF a save operation for Classification_Setting to Firebase_DB fails, THEN THE Web_App SHALL display an error notification indicating the save failure and SHALL retain the unsaved values in the form
6. WHEN Classification_Setting values are updated, THE Dashboard SHALL apply the new classification to the current pH reading within 2 seconds
7. THE Web_App SHALL display the classification label alongside the current pH value on the Dashboard

### Requirement 4: Statistical Views

**User Story:** Sebagai pengguna, saya ingin melihat statistik lengkap dari data pH, sehingga saya dapat menganalisis tren dan pola kualitas air dari waktu ke waktu.

#### Acceptance Criteria

1. THE Statistics_Module SHALL display a line chart showing pH values over a selectable time range (24 jam, 7 hari, 30 hari), with 24 jam selected as the default when the module is first opened
2. THE Statistics_Module SHALL calculate and display the average (to one decimal place), minimum, and maximum pH values for the selected time range
3. THE Statistics_Module SHALL display a history table of Sensor_Data readings with columns: timestamp, pH value, and classification label, sorted by timestamp in descending order (most recent first)
4. WHEN a User selects a different time range, THE Statistics_Module SHALL update all charts, statistics, and the history table within 2 seconds
5. THE Statistics_Module SHALL support pagination for the history table with 20 entries per page, displaying the current page number and total number of pages
6. THE Statistics_Module SHALL display the total number of readings and the percentage (to one decimal place) of time spent in each pH_Level classification for the selected period
7. IF no Sensor_Data exists for the selected time range, THEN THE Statistics_Module SHALL display an empty state message indicating no data is available for the selected period
8. IF the Statistics_Module fails to retrieve data from Firebase_DB, THEN THE Statistics_Module SHALL display an error message indicating data retrieval failure and provide a retry option

### Requirement 5: Extensible Sensor Architecture

**User Story:** Sebagai pengembang, saya ingin arsitektur yang dapat diperluas untuk sensor tambahan, sehingga di masa mendatang saya dapat menambahkan monitoring TDS, Turbidity, DO, dan Suhu tanpa perubahan besar pada sistem.

#### Acceptance Criteria

1. THE Web_App SHALL store Sensor_Data in Firebase_DB using a generic schema that includes: sensor type, value, unit, and timestamp
2. THE Web_App SHALL define sensor configuration (name, unit, minimum value, maximum value, and classification settings) as a separate data structure in Firebase_DB, where each sensor type has exactly one configuration entry
3. WHEN a new sensor type is added to the configuration, THE Dashboard SHALL render a monitoring card displaying the sensor name, current value with unit, classification label, and last-updated timestamp, based solely on the configuration and stored Sensor_Data
4. THE Web_App SHALL support a minimum of 5 sensor types simultaneously, each with independent value ranges and units as defined in their respective configuration entries
5. THE Firebase_DB schema SHALL organize Sensor_Data by sensor type to enable independent querying per sensor
6. IF a sensor configuration entry is missing required fields (name, unit, minimum value, maximum value), THEN THE Web_App SHALL not render the monitoring card for that sensor and SHALL display an indicator that the sensor configuration is incomplete

### Requirement 6: Responsive Web Design

**User Story:** Sebagai pengguna, saya ingin mengakses aplikasi monitoring dari berbagai perangkat, sehingga saya dapat memantau kualitas air dari desktop maupun perangkat mobile.

#### Acceptance Criteria

1. THE Web_App SHALL render without horizontal scrolling and without content overlap or truncation on screen widths from 320px to 1920px
2. THE Web_App SHALL use Tailwind CSS utility classes for all styling
3. WHEN the screen width is below 768px, THE Dashboard SHALL reorganize the layout to a single-column view and collapse navigation into a hamburger menu or equivalent toggle
4. THE Web_App SHALL maintain a minimum font size of 14px for body text and 12px for labels and captions across all supported screen widths
5. THE Web_App SHALL load the initial page within 3 seconds on a 10 Mbps connection with 50ms latency
6. WHILE the screen width is below 768px, THE Web_App SHALL render all interactive elements (buttons, links, form inputs) with a minimum tap target size of 44x44 pixels

### Requirement 7: Firebase Data Storage

**User Story:** Sebagai pengembang, saya ingin data sensor tersimpan dengan baik di Firebase, sehingga data dapat diakses secara real-time dan memiliki struktur yang konsisten.

#### Acceptance Criteria

1. THE Web_App SHALL write each Sensor_Data reading to Firebase_DB with fields: sensorType, value, unit, timestamp, and deviceId
2. THE Web_App SHALL use Firebase Realtime Database listeners for real-time data synchronization
3. WHEN Sensor_Data is written to Firebase_DB, THE Web_App SHALL validate that the value is a numeric type and within the configured range for the sensor type
4. IF Sensor_Data validation fails due to non-numeric value or value outside the configured range, THEN THE Web_App SHALL reject the write operation and display an error message indicating the validation failure reason to the User
5. THE Firebase_DB SHALL enforce security rules that restrict read and write access to authenticated users only
6. IF a write operation to Firebase_DB fails, THEN THE Web_App SHALL retry the operation up to 3 times with exponential backoff starting at 1 second (1s, 2s, 4s)
7. IF all 3 retry attempts to Firebase_DB fail, THEN THE Web_App SHALL display an error notification to the User indicating the data was not saved and discard the failed write operation
8. THE Web_App SHALL store the timestamp field in each Sensor_Data record as Unix epoch milliseconds (UTC)
