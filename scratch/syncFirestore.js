import fs from 'fs';
import path from 'path';
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, updateDoc } from "firebase/firestore";
import { calendarMatches } from '../src/utils/calendarData.js';
import { getCountryCode } from '../src/utils/flags.js';

// Helper to load dotenv
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  content.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const idx = trimmed.indexOf('=');
    if (idx === -1) return;
    const key = trimmed.substring(0, idx).trim();
    const val = trimmed.substring(idx + 1).trim();
    process.env[key] = val;
  });
}

const getMatchKey = (local, visitor, round) => {
  const localCode = getCountryCode(local);
  const visitorCode = getCountryCode(visitor);
  return `${localCode}-${visitorCode}-${round}`;
};

async function syncEnvironment(envFile, dbId = '(default)', label = '') {
  console.log(`\n========================================`);
  console.log(`Syncing ${label} using ${envFile}...`);
  console.log(`========================================`);
  
  // Clear env vars that firebase might use
  delete process.env.VITE_FIREBASE_API_KEY;
  delete process.env.VITE_FIREBASE_AUTH_DOMAIN;
  delete process.env.VITE_FIREBASE_DATABASE_URL;
  delete process.env.VITE_FIREBASE_PROJECT_ID;
  delete process.env.VITE_FIREBASE_STORAGE_BUCKET;
  delete process.env.VITE_FIREBASE_MESSAGING_SENDER_ID;
  delete process.env.VITE_FIREBASE_APP_ID;
  
  loadEnvFile(envFile);
  
  const firebaseConfig = {
    apiKey: process.env.VITE_FIREBASE_API_KEY,
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
    databaseURL: process.env.VITE_FIREBASE_DATABASE_URL,
    projectId: process.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.VITE_FIREBASE_APP_ID
  };
  
  if (!firebaseConfig.apiKey) {
    console.error(`ERROR: Could not load configuration from ${envFile}`);
    return;
  }
  
  const app = initializeApp(firebaseConfig, label);
  const db = getFirestore(app, dbId);
  
  console.log(`Connected to Firebase Project: ${firebaseConfig.projectId}, Database ID: ${dbId}`);
  
  const matchesSnap = await getDocs(collection(db, 'matches'));
  console.log(`Fetched ${matchesSnap.docs.length} matches from Firestore.`);
  
  let updatedCount = 0;
  let skippedCount = 0;
  let unmatchedCount = 0;
  
  for (const d of matchesSnap.docs) {
    const dbMatch = d.data();
    const dbKey = getMatchKey(dbMatch.local, dbMatch.visitor, dbMatch.round);
    
    // Find matching calendarMatch
    const calMatch = calendarMatches.find(cm => {
      const calKey = getMatchKey(cm.local, cm.visitor, cm.round);
      return calKey === dbKey;
    });
    
    if (calMatch) {
      const expectedDateTime = `${calMatch.date}T${calMatch.time}`;
      if (dbMatch.date !== expectedDateTime) {
        console.log(`  Updating match: ${dbMatch.local} vs ${dbMatch.visitor} (${dbMatch.round})`);
        console.log(`    Date: ${dbMatch.date} -> ${expectedDateTime}`);
        await updateDoc(doc(db, 'matches', d.id), { date: expectedDateTime });
        updatedCount++;
      } else {
        skippedCount++;
      }
    } else {
      console.log(`  WARNING: Unmatched Firestore match: ${dbMatch.local} vs ${dbMatch.visitor} (${dbMatch.round})`);
      unmatchedCount++;
    }
  }
  
  console.log(`Sync complete for ${label}.`);
  console.log(`  Updated: ${updatedCount}`);
  console.log(`  Skipped (already correct): ${skippedCount}`);
  console.log(`  Unmatched: ${unmatchedCount}`);
}

async function main() {
  try {
    // 1. Sync Quiniela 1 (Default)
    await syncEnvironment('.env.production', '(default)', 'Quiniela 1 (Default)');
    
    // 2. Sync Quiniela 2 (Haro)
    await syncEnvironment('.env.quiniela2', 'haroquinmundial', 'Quiniela 2 (Haro)');
  } catch (err) {
    console.error("Fatal error during sync:", err);
  }
  process.exit(0);
}

main();
