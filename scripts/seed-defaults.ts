/**
 * Script to seed default pH sensor configuration and classification
 * into Firebase Realtime Database.
 * 
 * Run once: npx vite-node scripts/seed-defaults.ts
 */
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, set } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyCvv9IX0eLpNNykl63befIG4esHigOf2kQ",
  authDomain: "monitoringair-a90b3.firebaseapp.com",
  databaseURL: "https://monitoringair-a90b3-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "monitoringair-a90b3",
  storageBucket: "monitoringair-a90b3.firebasestorage.app",
  messagingSenderId: "327532958868",
  appId: "1:327532958868:web:1c3aafaa4620efc01cd081",
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

async function seed() {
  console.log('Seeding sensor config...');
  
  // pH Sensor Configuration
  await set(ref(db, 'sensorConfigs/ph'), {
    sensorType: 'ph',
    name: 'pH',
    unit: 'pH',
    minValue: 0,
    maxValue: 14,
    decimalPlaces: 1,
    enabled: true,
  });
  console.log('✓ sensorConfigs/ph');

  // pH Classification Settings
  await set(ref(db, 'classifications/ph'), {
    sensorType: 'ph',
    ranges: [
      { label: 'Sangat Asam', min: 0, max: 3, color: 'bg-red-700' },
      { label: 'Asam', min: 3, max: 6, color: 'bg-orange-500' },
      { label: 'Normal', min: 6, max: 8, color: 'bg-green-500' },
      { label: 'Basa', min: 8, max: 11, color: 'bg-blue-500' },
      { label: 'Sangat Basa', min: 11, max: 14, color: 'bg-purple-700' },
    ],
  });
  console.log('✓ classifications/ph');

  // Sample latest reading (pH 7.2 - Normal)
  const now = Date.now();
  await set(ref(db, 'latest/ph'), {
    sensorType: 'ph',
    value: 7.2,
    unit: 'pH',
    timestamp: now,
    deviceId: 'sensor-ph-001',
  });
  console.log('✓ latest/ph (sample reading: 7.2)');

  // Add a few sample history readings
  const readings = [
    { value: 7.2, ts: now },
    { value: 6.8, ts: now - 300000 },
    { value: 7.0, ts: now - 600000 },
    { value: 7.5, ts: now - 900000 },
    { value: 6.5, ts: now - 1200000 },
    { value: 7.1, ts: now - 1500000 },
    { value: 8.0, ts: now - 1800000 },
    { value: 7.3, ts: now - 2100000 },
    { value: 6.9, ts: now - 2400000 },
    { value: 7.4, ts: now - 2700000 },
  ];

  for (let i = 0; i < readings.length; i++) {
    const r = readings[i]!;
    await set(ref(db, `readings/ph/sample_${i}`), {
      sensorType: 'ph',
      value: r.value,
      unit: 'pH',
      timestamp: r.ts,
      deviceId: 'sensor-ph-001',
    });
  }
  console.log(`✓ readings/ph (${readings.length} sample readings)`);

  console.log('\n🎉 Seeding complete! Refresh your dashboard.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
