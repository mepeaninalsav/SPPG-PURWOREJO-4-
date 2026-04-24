import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  getFirestore, 
  initializeFirestore,
  doc, 
  getDocFromCache, 
  getDocFromServer 
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with settings optimized for sandbox/iframe environments
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  ignoreUndefinedProperties: true,
}, (firebaseConfig as any).firestoreDatabaseId || "(default)");

// Diagnostic: Validate connection to Firestore
let isInitialConnectionTested = false;
const testConnection = async () => {
  if (isInitialConnectionTested) return;
  isInitialConnectionTested = true;

  try {
    // Attempt to verify connection with a short timeout hint if possible
    // Note: getDocFromServer is used to force a network check
    await getDocFromServer(doc(db, '_diagnostics', 'connection_test'));
    console.log('Firestore connection verified successfully.');
  } catch (error: any) {
    const isOffline = error.message?.includes('client is offline') || 
                      error.message?.includes('Could not reach Cloud Firestore backend');
                      
    if (isOffline) {
      console.warn('Firestore is currently unreachable. The app will continue in offline mode.');
    } else if (error.code === 'permission-denied') {
      console.log('Firestore connected (verified via permission-denied on restricted path).');
    } else {
      console.error('Firestore connection diagnostic details:', error.message || error);
    }
  }
};

// Run diagnostics in background
if (typeof window !== 'undefined') {
  testConnection();
}

export const auth = getAuth(app);
export const storage = getStorage(app);
