import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Replace with your real Firebase config values from the Firebase Console (Web App Setup)
const firebaseConfig = {
  apiKey: "PLACEHOLDER_API_KEY",
  authDomain: "PLACEHOLDER_AUTH_DOMAIN",
  projectId: "PLACEHOLDER_PROJECT_ID",
  storageBucket: "PLACEHOLDER_STORAGE_BUCKET",
  messagingSenderId: "PLACEHOLDER_MESSAGING_SENDER_ID",
  appId: "PLACEHOLDER_APP_ID"
};

// Determine if real credentials have been configured
const isFirebaseConfigured = 
  firebaseConfig.apiKey && 
  firebaseConfig.apiKey !== "" && 
  !firebaseConfig.apiKey.includes("PLACEHOLDER");

let app;
let auth;
let db;
let storage;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
    console.log("Firebase App initialized successfully.");
  } catch (error) {
    console.error("Firebase config initialization failed:", error);
  }
} else {
  console.warn(
    "------------- FIREBASE WARNING -------------\n" +
    "Firebase is not configured yet! The application will run in Demo/Mock Mode.\n" +
    "You can insert your Firebase Console keys inside: \n" +
    "src/services/firebase/firebaseConfig.js\n" +
    "---------------------------------------------"
  );
}

export { auth, db, storage, isFirebaseConfigured };
export default app;
