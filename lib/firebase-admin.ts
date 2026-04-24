import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import firebaseConfig from '../firebase-applet-config.json';

if (!admin.apps.length) {
  try {
    const projectId = firebaseConfig.projectId;
    if (!projectId) {
      throw new Error('Project ID missing in firebase-applet-config.json');
    }
    
    console.log('Initializing Firebase Admin for project:', projectId);
    
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: projectId,
    });
  } catch (error: any) {
    if (error.code === 'app/duplicate-app') {
      console.log('Firebase Admin already initialized');
    } else {
      console.error('Firebase Admin init error:', error);
    }
  }
}

// Get the specific database ID
const databaseId = (firebaseConfig as any).firestoreDatabaseId;

// Initialize Firestore with the specific database ID if it's not the default
// In firebase-admin 11.4.0+, getFirestore accepts a databaseId as the second parameter
const getAdminDb = () => {
  try {
    const app = admin.app();
    const dbId = (firebaseConfig as any).firestoreDatabaseId;
    
    console.log(`Getting Firestore for database ID: ${dbId || '(default)'} in project: ${firebaseConfig.projectId}`);
    
    const db = getFirestore(
      app,
      (dbId && dbId !== '(default)') ? dbId : undefined
    );
    
    return db;
  } catch (error) {
    console.error('Failed to get Firestore admin instance:', error);
    throw error;
  }
};

export const adminDb = getAdminDb();

// We still need settings for ignoreUndefinedProperties
if (adminDb) {
  try {
    adminDb.settings({ ignoreUndefinedProperties: true });
    console.log(`Firestore settings applied successfully`);
  } catch (e) {
    // Settings might already be applied or cannot be changed after first use
    console.warn('Note: Could not apply Firestore settings:', e);
  }
}

export const adminMessaging = admin.messaging();
