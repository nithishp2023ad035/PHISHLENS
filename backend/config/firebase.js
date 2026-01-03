import admin from 'firebase-admin';
import dotenv from 'dotenv';

dotenv.config();

const firebaseConfig = {
  type: 'service_account',
  project_id: process.env.FIREBASE_PROJECT_ID || 'phishlens-hackathon',
  private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
  private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  client_email: process.env.FIREBASE_CLIENT_EMAIL,
  client_id: process.env.FIREBASE_CLIENT_ID,
  auth_uri: process.env.FIREBASE_AUTH_URI || 'https://accounts.google.com/o/oauth2/auth',
  token_uri: process.env.FIREBASE_TOKEN_URI || 'https://oauth2.googleapis.com/token',
};

// Initialize Firebase Admin SDK
try {
  if (!admin.apps.length) {
    const hasServiceAccount = firebaseConfig.private_key && firebaseConfig.client_email && firebaseConfig.project_id;
    if (hasServiceAccount) {
      admin.initializeApp({
        credential: admin.credential.cert(firebaseConfig),
      });
    } else {
      admin.initializeApp();
    }
    console.log('✓ Firebase Admin initialized');
  }
} catch (error) {
  console.error('Firebase initialization error (optional):', error.message);
  // Continue without Firebase if credentials not available
}

export const auth = admin.auth();
export const db = admin.firestore();
export const getFirebaseAuth = () => auth;
export const getFirebaseDb = () => db;
export default admin;
