import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/firebaseConfig';

let localSettings = {
  cowFatCoeff: 6.0,
  cowSnfCoeff: 3.8,
  bufFatCoeff: 6.5,
  bufSnfCoeff: 4.2,
  cowRetailPrice: 50.0,
  bufRetailPrice: 70.0,
  dairyName: "Gokul Dairy Cooperative",
  dairyPhone: "+91 9988776655",
  dairyAddress: "Milk Colony Area, Jaipur Rural"
};

export const getSettings = async () => {
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, 'settings', 'config');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        localSettings = { ...localSettings, ...docSnap.data() };
      }
    } catch (err) {
      console.log("Error getting settings from Firestore:", err);
    }
  }
  return localSettings;
};

export const saveSettings = async (settings) => {
  localSettings = { ...localSettings, ...settings };
  if (isFirebaseConfigured && db) {
    try {
      const docRef = doc(db, 'settings', 'config');
      await setDoc(docRef, settings, { merge: true });
    } catch (err) {
      console.log("Error saving settings to Firestore:", err);
    }
  }
  return localSettings;
};
