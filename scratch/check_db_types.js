import fs from 'fs';
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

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

loadEnvFile('.env.production');

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.VITE_FIREBASE_DATABASE_URL,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function check() {
  console.log("--- Checking Users ---");
  const uSnap = await getDocs(collection(db, 'users'));
  uSnap.docs.forEach(doc => {
    const u = doc.data();
    console.log(`User ID: ${doc.id}, Name: ${JSON.stringify(u.name)}, Role: ${u.role}, AccessCode: ${u.accessCode}`);
  });

  console.log("\n--- Checking Matches ---");
  const mSnap = await getDocs(collection(db, 'matches'));
  mSnap.docs.forEach(doc => {
    const m = doc.data();
    const dateType = typeof m.date;
    const isTimestamp = m.date && typeof m.date.toDate === 'function';
    if (dateType !== 'string' || isTimestamp) {
      console.log(`Match ID: ${doc.id}, Teams: ${m.local} vs ${m.visitor}, Round: ${m.round}, Date:`, m.date, `(Type: ${dateType}, isTimestamp: ${isTimestamp})`);
    }
  });

  process.exit(0);
}

check().catch(e => {
  console.error("Error in check:", e);
  process.exit(1);
});
