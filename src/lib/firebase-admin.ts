
import admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

// This function ensures that the Firebase Admin SDK is initialized only once.
function initializeAdminApp() {
  if (admin.apps.length > 0) {
    return admin.app();
  }

  try {
    // First, try to use environment variables (recommended for production)
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY;

    if (projectId && clientEmail && privateKey) {
      // Initialize with environment variables
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey: privateKey.replace(/\\n/g, '\n'), // Handle escaped newlines
        }),
      });
      console.log('✅ Firebase Admin initialized with environment variables');
      return admin.app();
    }

    // Fallback: Try to load from service account file
    const serviceAccountPath = path.join(process.cwd(), 'firebase-service-account.json');
    
    if (!fs.existsSync(serviceAccountPath)) {
      throw new Error(
        'Firebase service account not configured. Please either:\n' +
        '1. Add firebase-service-account.json to the root directory, OR\n' +
        '2. Set environment variables: FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY'
      );
    }

    const serviceAccount = require('../../firebase-service-account.json');

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });

    console.log('✅ Firebase Admin initialized with service account file');
    return admin.app();
  } catch (error: any) {
    console.error('❌ Firebase admin initialization error:', error.message);
    throw new Error(`Failed to initialize Firebase Admin SDK: ${error.message}`);
  }
}

// Initialize the app
let adminApp: admin.app.App | null = null;
let initError: Error | null = null;

try {
  adminApp = initializeAdminApp();
} catch (error: any) {
  initError = error;
  console.error('⚠️ Firebase Admin SDK initialization failed:', error.message);
}

export function getAdminDb() {
  if (initError) {
    throw initError;
  }
  if (!adminApp) {
    throw new Error('Firebase Admin SDK is not initialized');
  }
  return adminApp.firestore();
}

export function getAdminAuth() {
  if (initError) {
    throw initError;
  }
  if (!adminApp) {
    throw new Error('Firebase Admin SDK is not initialized');
  }
  return adminApp.auth();
}
