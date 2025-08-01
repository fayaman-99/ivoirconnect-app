
import admin from 'firebase-admin';
import { getApps } from 'firebase-admin/app';

// --- Firebase Initialization for Server-Side (Admin SDK) ---

// This is the recommended approach for Firebase App Hosting.
// By not passing any configuration to initializeApp(), the Admin SDK
// automatically detects the project's service account credentials
// from the App Hosting environment.

if (getApps().length === 0) {
    admin.initializeApp();
    console.log("Firebase Admin SDK initialized for App Hosting environment.");
}

const db = admin.firestore();
const storage = admin.storage();

export { db, storage };
