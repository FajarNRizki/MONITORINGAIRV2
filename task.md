# Implementation Plan: Water Quality Monitoring

## Overview

Implementasi aplikasi web monitoring kualitas air menggunakan TypeScript, React 18, Tailwind CSS, dan Firebase (Authentication + Realtime Database). Pendekatan implementasi mengikuti arsitektur berlayer dari design document: Domain Layer (pure functions) → Service Layer (Firebase) → Hook Layer → UI Layer. Pembangunan dilakukan secara inkremental: setup proyek → domain logic (dengan property tests) → service layer → hooks → UI per halaman → wiring akhir.

Setiap task membangun di atas task sebelumnya tanpa kode yang menggantung. Property-based tests menggunakan `fast-check` untuk memvalidasi correctness properties pada klasifikasi, statistik, dan validasi. Sub-task bertanda `*` adalah opsional (test-related) dan dapat dilewati untuk MVP cepat.

## Tasks

- [ ] 1. Project scaffolding and tooling setup
  - [ ] 1.1 Initialize Vite + React + TypeScript project
    - Create project with `npm create vite@latest` using `react-ts` template
    - Configure `tsconfig.json` with `strict: true`, `noUncheckedIndexedAccess: true`
    - Configure path alias `@/*` → `src/*`
    - Add `.gitignore`, `README.md`, `.env.example`
    - _Requirements: 6.2_

  - [ ] 1.2 Install and configure Tailwind CSS
    - Install `tailwindcss`, `postcss`, `autoprefixer`
    - Generate `tailwind.config.js` and `postcss.config.js`
    - Configure content paths for `src/**/*.{ts,tsx}`
    - Set base font-size rules (min 14px body, 12px labels) via base layer
    - Create `src/index.css` with `@tailwind` directives
    - _Requirements: 6.2, 6.4_

  - [ ] 1.3 Install runtime dependencies
    - Install `firebase`, `react-router-dom@6`, `chart.js`, `react-chartjs-2`
    - Install dev deps: `vitest`, `@vitest/ui`, `fast-check`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`
    - Configure `vitest.config.ts` with `jsdom` environment and setup file
    - Add npm scripts: `dev`, `build`, `preview`, `test`, `test:run`, `lint`, `typecheck`
    - _Requirements: 6.2_

  - [ ] 1.4 Create folder structure per design
    - Create directories: `src/firebase`, `src/domain`, `src/services`, `src/hooks`, `src/contexts`, `src/components/{layout,sensor,common,charts}`, `src/pages`, `src/types`
    - Add placeholder `index.ts` where relevant
    - _Requirements: 5.1_

- [ ] 2. Core types and domain layer
  - [ ] 2.1 Define TypeScript types for sensors and classification
    - Create `src/types/sensor.ts` with `SensorReading`, `SensorReadingInput`, `SensorConfig` interfaces
    - Create `src/types/classification.ts` with `ClassificationRange`, `ClassificationSetting` interfaces
    - Create `src/types/auth.ts` with minimal `AuthUser` type wrapping Firebase user
    - Export all via `src/types/index.ts` barrel
    - _Requirements: 5.1, 5.2, 7.1, 7.8_

  - [ ] 2.2 Implement classification engine (pure)
    - Create `src/domain/classification.ts` with `classify(value, setting): ClassificationRange | null`
    - Handle inclusive lower / exclusive upper bounds, except last range upper is inclusive
    - Return `null` if value is outside full range (for extensibility beyond pH)
    - Create `getDefaultPhClassification(): ClassificationSetting` with 5 pH categories per design table
    - _Requirements: 3.1, 3.6, 3.7_

  - [ ] 2.3 Implement classification validation (pure)
    - Create `src/domain/validation.ts` with `validateClassification(setting): ValidationResult`
    - Check: at least 2 ranges, sorted ascending, no overlap, continuous (no gap), covers full [min, max] scale, each bound at most 1 decimal place
    - Return structured `{ valid: boolean, error?: string }` identifying which rule was violated
    - _Requirements: 3.2, 3.3_

  - [ ] 2.4 Property test for classification engine
    - **Property 1: Classification is deterministic and single-bucket** — for any valid setting and any value in [scaleMin, scaleMax], `classify` returns exactly one range whose bounds contain the value
    - **Property 2: Boundary semantics** — for any valid setting, `classify(range.min)` returns that range; `classify(range.max)` returns the next range (or the same range if it is the last one)
    - **Validates: Requirements 3.1, 3.7**
    - Use `fast-check` arbitraries to generate valid `ClassificationSetting` instances
    - _Requirements: 3.1, 3.7_

  - [ ] 2.5 Property test for classification validation
    - **Property 3: Valid settings roundtrip** — any setting produced by the valid-setting arbitrary passes `validateClassification`
    - **Property 4: Invalid settings are rejected** — settings with injected overlap, gap, or single range fail validation with a specific error
    - **Validates: Requirements 3.2, 3.3**
    - _Requirements: 3.2, 3.3_

  - [ ] 2.6 Implement statistics engine (pure)
    - Create `src/domain/statistics.ts` with `computeStats(readings): { avg, min, max, count }`
    - Round `avg` to one decimal place for display, keep raw value available
    - Create `computeDistribution(readings, setting): { label, count, percentage }[]` with percentage rounded to 1 decimal
    - Create `filterByRange(readings, fromTs, toTs): SensorReading[]`
    - _Requirements: 4.2, 4.6_

  - [ ] 2.7 Property test for statistics engine
    - **Property 5: Min ≤ Avg ≤ Max** — for any non-empty readings array, `min ≤ avg ≤ max` within rounding tolerance
    - **Property 6: Distribution percentages sum to 100** — for any non-empty readings and valid setting, the sum of distribution percentages equals 100.0 (±0.1 for rounding)
    - **Property 7: Count matches input length** — `computeStats(readings).count === readings.length`
    - **Validates: Requirements 4.2, 4.6**
    - _Requirements: 4.2, 4.6_

  - [ ] 2.8 Implement validation helpers (email, password, sensor value)
    - In `src/domain/validation.ts`, add `isValidEmail(s: string)`, `isValidPassword(s: string)` (≥8 chars, ≥1 letter, ≥1 digit)
    - Add `isValidSensorValue(value, config): { valid, error? }` checking numeric and within `[minValue, maxValue]`
    - _Requirements: 1.4, 1.5, 7.3, 7.4_

  - [ ] 2.9 Property test for sensor value validation
    - **Property 8: In-range acceptance** — for any config and numeric value in `[minValue, maxValue]`, `isValidSensorValue` returns valid
    - **Property 9: Out-of-range rejection** — for any config and numeric value outside `[minValue, maxValue]`, it returns invalid with a range error
    - **Validates: Requirements 7.3, 7.4**
    - _Requirements: 7.3, 7.4_

  - [ ] 2.10 Implement formatting helpers (pure)
    - Create `src/domain/formatting.ts` with `formatTimestamp(ts: number): string` producing `DD/MM/YYYY HH:mm:ss` in local timezone
    - Add `formatSensorValue(value, decimalPlaces)`, `formatPercent(n)` helpers
    - _Requirements: 2.2, 2.3, 4.2, 4.6_

  - [ ] 2.11 Unit tests for formatting helpers
    - Test fixed timestamps for format correctness and DST edge cases
    - Test decimal rounding for 0, 1, 2 decimal places
    - _Requirements: 2.2, 2.3_

- [ ] 3. Checkpoint - Domain layer complete
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Firebase configuration and security rules
  - [ ] 4.1 Initialize Firebase app in client
    - Create `src/firebase/config.ts` initializing Firebase app with projectId `monitoringair-a90b3`
    - Export `auth`, `rtdb` singletons
    - Set auth persistence to `browserLocalPersistence`
    - Read env vars from `import.meta.env.VITE_FIREBASE_*` with fallback to hardcoded public config
    - Document env var names in `.env.example`
    - _Requirements: 7.2_

  - [ ] 4.2 Author Firebase Realtime Database security rules
    - Create `database.rules.json` in project root
    - Root-level `.read` and `.write` require `auth != null`
    - Add per-node `.validate` rules for `readings/$sensorType/$pushId` requiring required fields with correct types
    - Add `.indexOn: ["timestamp"]` under `readings/$sensorType`
    - Add `.validate` rules for `latest/$sensorType` and `sensorConfigs/$sensorType`
    - Add `firebase.json` with `"database": { "rules": "database.rules.json" }`
    - _Requirements: 7.5_

  - [ ] 4.3 Seed default data documentation
    - Create `scripts/seed-defaults.md` documenting the default `sensorConfigs/ph` entry and `classifications/ph` ranges from the design
    - Include the exact JSON payload for manual import via Firebase console or CLI
    - _Requirements: 3.1, 5.2_

- [ ] 5. Service layer
  - [ ] 5.1 Implement retry helper with exponential backoff
    - Create `src/services/retry.ts` exporting `withRetry<T>(op, maxAttempts=3, baseDelayMs=1000)`
    - Delays 1s, 2s, 4s; stop after `maxAttempts` failures and rethrow last error
    - Export `sleep(ms)` helper
    - _Requirements: 7.6, 7.7_

  - [ ] 5.2 Unit test for retry helper
    - Test success on first try, success after 2 failures, total failure after 3 attempts
    - Test delay sequence using fake timers
    - _Requirements: 7.6, 7.7_

  - [ ] 5.3 Implement AuthService
    - Create `src/services/AuthService.ts` implementing `signIn`, `signUp`, `signOut`, `onAuthStateChanged`, `getCurrentUser`
    - Map Firebase auth errors to generic messages for `signIn` (not revealing email vs password)
    - In `signUp`, validate email format and password strength before calling Firebase; throw specific error on registration validation failure
    - Store `lastLoginAt` timestamp in `localStorage` on successful sign-in for 7-day client-side enforcement
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_

  - [ ] 5.4 Implement SensorService
    - Create `src/services/SensorService.ts` implementing `subscribeLatest`, `getHistory`, `writeReading`, `subscribeConnection`
    - `subscribeLatest` uses `onValue` on `latest/{sensorType}`
    - `getHistory` uses `query(ref('readings/{sensorType}'), orderByChild('timestamp'), startAt(fromTs), endAt(toTs))`
    - `writeReading` validates value via `isValidSensorValue` using config, then does multi-path `update()` to `readings/{type}/{pushId}` and `latest/{type}`, wrapped in `withRetry`
    - `subscribeConnection` uses `onValue('.info/connected')`
    - _Requirements: 2.1, 2.6, 2.7, 2.9, 5.1, 5.5, 7.1, 7.2, 7.3, 7.4, 7.6, 7.7, 7.8_

  - [ ] 5.5 Implement ConfigService
    - Create `src/services/ConfigService.ts` implementing `subscribeSensorConfigs`, `subscribeClassification`, `saveClassification`, `getDefaultClassification`
    - `saveClassification` validates with `validateClassification` before writing; rejects on validation failure
    - Wrap writes with `withRetry`
    - Expose `isConfigComplete(config): boolean` checking required fields (name, unit, minValue, maxValue)
    - _Requirements: 3.2, 3.3, 3.4, 3.5, 3.6, 5.2, 5.6_

  - [ ] 5.6 Unit tests for services (Firebase mocked)
    - Mock Firebase SDK; verify `SensorService.writeReading` rejects invalid values without writing
    - Verify `ConfigService.saveClassification` rejects invalid classification without writing
    - Verify retry is invoked on transient failures
    - _Requirements: 3.3, 7.3, 7.4, 7.6_

- [ ] 6. Checkpoint - Service layer complete
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. React contexts and custom hooks
  - [ ] 7.1 Implement AuthContext and useAuth hook
    - Create `src/contexts/AuthContext.tsx` exposing `{ user, loading, signIn, signUp, signOut }`
    - Subscribe to `AuthService.onAuthStateChanged` on mount; unsubscribe on unmount
    - Check `lastLoginAt` on mount; if > 7 days, auto `signOut`
    - Create `src/hooks/useAuth.ts` reading from context
    - _Requirements: 1.1, 1.2, 1.6, 1.7_

  - [ ] 7.2 Implement ConfigContext and useSensorConfig hook
    - Create `src/contexts/ConfigContext.tsx` subscribing to all sensor configs and classifications
    - Expose `{ configs, classifications, loading }`
    - Create `src/hooks/useSensorConfig.ts` returning single or all configs
    - _Requirements: 5.2, 5.3, 5.6_

  - [ ] 7.3 Implement useConnectionStatus hook
    - Create `src/hooks/useConnectionStatus.ts` subscribing to `SensorService.subscribeConnection`
    - Debounce disconnection state by up to 5 seconds to avoid flicker, but surface within 5s per AC 2.6
    - _Requirements: 2.6, 2.9_

  - [ ] 7.4 Implement useSensorReading hook
    - Create `src/hooks/useSensorReading.ts` accepting `sensorType` and returning `{ reading, status, classification }`
    - Subscribe via `SensorService.subscribeLatest`
    - Use `setInterval(1000)` to compute `status`: `'no-data' | 'offline' | 'online'` based on `Date.now() - reading.timestamp > 60000`
    - Compute `classification` via `classify(reading.value, setting)` reactively when reading or setting changes
    - Cleanup interval and subscription on unmount
    - _Requirements: 2.1, 2.2, 2.4, 2.5, 2.7, 2.8, 3.6, 3.7_

  - [ ] 7.5 Unit tests for useSensorReading offline detection
    - Use fake timers to verify status transitions: no-data → online (on first reading) → offline (after 60s silence)
    - Verify last reading and timestamp are retained when offline
    - _Requirements: 2.5_

  - [ ] 7.6 Implement useSensorHistory hook
    - Create `src/hooks/useSensorHistory.ts` accepting `sensorType` and `range: '24h' | '7d' | '30d'`
    - Compute `fromTs`/`toTs` from range; call `SensorService.getHistory`
    - Return `{ data, loading, error, refetch }`; invalidate cache when `range` changes
    - _Requirements: 4.1, 4.4, 4.7, 4.8_

  - [ ] 7.7 Implement usePagination helper hook
    - Create `src/hooks/usePagination.ts` generic `<T>(items, pageSize)` returning `{ page, setPage, totalPages, pageItems }`
    - Clamp `page` to `[1, totalPages]`; default pageSize 20
    - _Requirements: 4.5_

- [ ] 8. Shared UI components
  - [ ] 8.1 Implement common form components
    - Create `src/components/common/Button.tsx`, `Input.tsx`, `ErrorBanner.tsx`, `LoadingSpinner.tsx`, `OfflineIndicator.tsx`
    - Ensure all interactive elements meet 44x44px tap target on mobile (`min-h-[44px] min-w-[44px]`)
    - Use Tailwind classes exclusively; no inline styles or CSS modules
    - _Requirements: 6.2, 6.6_

  - [ ] 8.2 Implement ClassificationBadge component
    - Create `src/components/sensor/ClassificationBadge.tsx` accepting `ClassificationRange | null`
    - Apply `color` field as Tailwind class (e.g., `bg-green-500`)
    - Show fallback "Tidak diklasifikasikan" when range is null
    - _Requirements: 2.4, 3.7_

  - [ ] 8.3 Implement SensorValueDisplay component
    - Create `src/components/sensor/SensorValueDisplay.tsx` rendering formatted value + unit with large text (text-5xl)
    - Delegate formatting to `formatSensorValue` from domain layer
    - Show "—" placeholder when value is null
    - _Requirements: 2.2, 2.8_

  - [ ] 8.4 Implement generic SensorCard component
    - Create `src/components/sensor/SensorCard.tsx` with props `{ config, reading, classification, status }`
    - Render: sensor name, value display, classification badge, formatted timestamp, status indicator dot
    - When `status === 'no-data'`, show "Tidak ada data" placeholder instead of value/classification
    - When `status === 'offline'`, render muted overlay + "Sensor offline" label but keep last value and timestamp visible
    - When `status === 'config-incomplete'`, render warning card with message "Konfigurasi sensor tidak lengkap"
    - _Requirements: 2.2, 2.3, 2.4, 2.5, 2.8, 5.3, 5.6_

  - [ ] 8.5 Component tests for SensorCard
    - Render all four status states and assert visible content
    - Verify value hidden in no-data state and retained in offline state
    - _Requirements: 2.5, 2.8, 5.6_

- [ ] 9. Layout and routing
  - [ ] 9.1 Implement Navbar and HamburgerMenu
    - Create `src/components/layout/Navbar.tsx` with logo, nav links (Dashboard, Statistics, Settings), logout button
    - Create `src/components/layout/HamburgerMenu.tsx` rendered only when width < 768px via Tailwind `md:hidden`
    - Hamburger collapses nav links into a toggled drawer
    - _Requirements: 6.3_

  - [ ] 9.2 Implement AppShell layout
    - Create `src/components/layout/AppShell.tsx` rendering `<Navbar>` + `<ConnectionBanner>` + `<Outlet>`
    - `<ConnectionBanner>` shows when `useConnectionStatus()` returns false; auto-dismiss on reconnect
    - _Requirements: 2.6, 2.9, 6.3_

  - [ ] 9.3 Implement ProtectedRoute and router setup
    - Create `src/components/layout/ProtectedRoute.tsx` reading `useAuth()`; redirect to `/login` when `!user`
    - Update `src/App.tsx` with `BrowserRouter` and routes per design (`/login`, `/register`, `/`, `/statistics`, `/settings`, `*`)
    - Wrap protected routes in `<AppShell>`
    - Redirect authenticated users away from `/login` and `/register`
    - _Requirements: 1.1, 1.6, 1.7_

- [ ] 10. Authentication pages
  - [ ] 10.1 Implement LoginPage
    - Create `src/pages/LoginPage.tsx` with email + password form
    - Client-side validation: email format, non-empty password
    - Call `useAuth().signIn`; on error, display generic message "Email atau password salah"
    - On success, navigate to `/`
    - Use Tailwind centered-card layout (`max-w-md`), responsive
    - _Requirements: 1.1, 1.2, 1.3_

  - [ ] 10.2 Implement RegisterPage
    - Create `src/pages/RegisterPage.tsx` with email, password, confirm password fields
    - Inline validation indicators: "✓ 8+ karakter", "✓ huruf", "✓ angka"
    - On submit error (email taken or weak password), display specific error and preserve email field
    - On success, navigate to `/`
    - _Requirements: 1.4, 1.5_

  - [ ] 10.3 Integration tests for auth flows
    - Test: invalid credentials shows generic error
    - Test: successful signup navigates to dashboard
    - Test: weak password rejected with specific message
    - _Requirements: 1.2, 1.3, 1.4, 1.5_

- [ ] 11. Dashboard page
  - [ ] 11.1 Implement SensorCardContainer
    - Create `src/pages/dashboard/SensorCardContainer.tsx` (or inline in DashboardPage) that accepts `config: SensorConfig`
    - Internally calls `useSensorReading(config.sensorType)` and reads matching classification from `ConfigContext`
    - Determines `status`: `'config-incomplete' | 'no-data' | 'offline' | 'online'` in that precedence
    - Renders `<SensorCard>` with all props
    - _Requirements: 5.3, 5.6_

  - [ ] 11.2 Implement DashboardPage with config-driven rendering
    - Create `src/pages/DashboardPage.tsx`
    - Read `configs` from `ConfigContext`; filter `enabled === true`
    - Render responsive grid: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4`
    - Map each config to `<SensorCardContainer>`; NO sensor-type switch-case
    - Show empty-state message if no enabled configs exist
    - _Requirements: 2.1, 2.7, 5.3, 5.4, 6.1, 6.3_

  - [ ] 11.3 Property test: dashboard renders card per enabled config
    - **Property 10: Card count equals enabled-config count** — for any set of ≥1 and ≤10 configs with arbitrary enabled flags, the number of rendered `SensorCard` equals the number of enabled configs with complete required fields
    - **Validates: Requirements 5.3, 5.4, 5.6**
    - Use `fast-check` with React Testing Library
    - _Requirements: 5.3, 5.4, 5.6_

- [ ] 12. Settings page - Classification editor
  - [ ] 12.1 Implement classification editor UI
    - Create `src/pages/SettingsPage.tsx` with tab per sensor type (pH tab active, others disabled)
    - Render editable table: Label | Min | Max | Color | Remove
    - Buttons: "Tambah kategori", "Reset ke default", "Simpan"
    - Use controlled form state in React
    - _Requirements: 3.1_

  - [ ] 12.2 Wire validation and save flow
    - On every edit, run `validateClassification`; show inline error messages for specific rule violations
    - Disable "Simpan" when invalid
    - On Simpan: call `ConfigService.saveClassification`; on success show toast, on failure show error banner and retain unsaved values
    - _Requirements: 3.2, 3.3, 3.4, 3.5, 3.6_

  - [ ] 12.3 Integration test for classification save flow
    - Test: overlapping ranges produces inline error and Save disabled
    - Test: valid save succeeds and dashboard reflects new classification (via ConfigContext)
    - Test: save failure shows error banner and preserves form values
    - _Requirements: 3.2, 3.3, 3.5, 3.6_

- [ ] 13. Statistics page
  - [ ] 13.1 Implement PhLineChart component
    - Create `src/components/charts/PhLineChart.tsx` wrapping `react-chartjs-2` Line
    - Props: `data: SensorReading[]`, `range: '24h' | '7d' | '30d'`
    - Use time-scale x-axis with appropriate tick formatting per range
    - _Requirements: 4.1_

  - [ ] 13.2 Implement range selector and stats summary
    - In `src/pages/StatisticsPage.tsx`, render range selector (24h default, 7d, 30d)
    - Call `useSensorHistory('ph', range)`
    - Compute and display `{ avg, min, max, count }` via `computeStats`
    - Avg rounded to 1 decimal place
    - _Requirements: 4.1, 4.2, 4.4_

  - [ ] 13.3 Implement distribution display
    - Render distribution section showing each classification label with count and percentage (1 decimal)
    - Use `computeDistribution(data, classificationSetting)`
    - _Requirements: 4.6_

  - [ ] 13.4 Implement history table with pagination
    - Render table with columns Timestamp | pH | Classification, sorted desc by timestamp
    - Use `usePagination(data, 20)` for pagination
    - Show "Page X of Y" with Prev/Next buttons; disable boundaries
    - _Requirements: 4.3, 4.5_

  - [ ] 13.5 Handle empty and error states
    - When `data.length === 0` and not loading, show "Tidak ada data untuk periode ini"
    - When `error`, show error message and "Coba lagi" button calling `refetch`
    - _Requirements: 4.7, 4.8_

  - [ ] 13.6 Unit tests for statistics page rendering
    - Test empty state rendering
    - Test error state and retry button invokes refetch
    - Test pagination page change updates displayed rows
    - _Requirements: 4.5, 4.7, 4.8_

- [ ] 14. Checkpoint - All pages implemented
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 15. Responsive design verification and polish
  - [ ] 15.1 Audit and enforce responsive breakpoints
    - Review all pages at widths 320, 375, 768, 1024, 1440, 1920 via Tailwind responsive classes
    - Ensure no horizontal scroll, no content overlap or truncation
    - Ensure mobile (<768px) uses single column and hamburger nav
    - Verify minimum font sizes: body ≥14px, labels ≥12px
    - _Requirements: 6.1, 6.3, 6.4, 6.5_

  - [ ] 15.2 Enforce 44x44 tap targets on mobile
    - Audit all Button, Input, link components for `min-h-[44px]` on `<md` breakpoints
    - Add Tailwind utility class overrides where missing
    - _Requirements: 6.6_

  - [ ] 15.3 Snapshot / visual responsive tests
    - Add RTL tests rendering each page at mobile and desktop viewport
    - Assert hamburger present on mobile, horizontal nav on desktop
    - _Requirements: 6.1, 6.3_

- [ ] 16. Final integration and wiring
  - [ ] 16.1 Wire providers and router in main entry
    - Update `src/main.tsx` to wrap `<App>` with `<AuthProvider>` and `<ConfigProvider>`
    - Ensure ConfigProvider only subscribes when user is authenticated
    - Verify no memory leaks: all Firebase listeners unsubscribe on logout/unmount
    - _Requirements: 1.1, 5.2_

  - [ ] 16.2 End-to-end manual verification checklist (automated where possible)
    - Write a small Vitest integration test that mounts `<App>` with mocked Firebase and asserts: unauthenticated → redirected to `/login`; after mocked signIn → dashboard renders
    - _Requirements: 1.1, 1.2, 2.7_

  - [ ] 16.3 Full integration test suite
    - End-to-end flows using mocked Firebase: login → dashboard receives real-time update → settings changes classification → dashboard label updates → statistics shows history
    - _Requirements: 2.1, 3.6, 4.1, 4.3_

- [ ] 17. Final checkpoint - All tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional (test-related) and can be skipped for faster MVP delivery. Core implementation tasks are never optional.
- Each task references specific acceptance criteria (granular sub-requirements) for traceability.
- Checkpoints (tasks 3, 6, 14, 17) ensure incremental validation at natural boundaries.
- Property-based tests (fast-check) validate universal correctness properties on the pure domain layer: classification, statistics, validation.
- Unit and integration tests validate specific examples, edge cases, and UI behavior.
- The Domain Layer MUST remain free of Firebase imports to preserve testability.
- Config-driven rendering is an invariant: no hard-coded `'ph'` literals in Domain or UI; adding a new sensor type is a data change only.
- Firebase project id is `monitoringair-a90b3`; env vars follow `VITE_FIREBASE_*` convention.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3", "1.4"] },
    { "id": 2, "tasks": ["2.1", "4.1", "4.2", "4.3", "5.1"] },
    { "id": 3, "tasks": ["2.2", "2.3", "2.6", "2.8", "2.10", "5.2"] },
    { "id": 4, "tasks": ["2.4", "2.5", "2.7", "2.9", "2.11", "5.3", "5.4", "5.5"] },
    { "id": 5, "tasks": ["5.6", "7.1", "7.2", "7.3", "7.7"] },
    { "id": 6, "tasks": ["7.4", "7.6", "8.1", "8.2", "8.3"] },
    { "id": 7, "tasks": ["7.5", "8.4", "9.1", "13.1"] },
    { "id": 8, "tasks": ["8.5", "9.2"] },
    { "id": 9, "tasks": ["9.3", "11.1"] },
    { "id": 10, "tasks": ["10.1", "10.2", "11.2", "12.1", "13.2"] },
    { "id": 11, "tasks": ["10.3", "11.3", "12.2", "13.3", "13.4", "13.5"] },
    { "id": 12, "tasks": ["12.3", "13.6", "15.1", "15.2"] },
    { "id": 13, "tasks": ["15.3", "16.1"] },
    { "id": 14, "tasks": ["16.2"] },
    { "id": 15, "tasks": ["16.3"] }
  ]
}
```
