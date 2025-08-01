
import admin from 'firebase-admin';
import { getApps } from 'firebase-admin/app';

// --- Firebase Admin Initialization ---
// This is the simplest and most robust way to initialize for App Hosting.
// Credentials are automatically injected by the environment.
// We only initialize if no apps exist to prevent re-initialization.
if (getApps().length === 0) {
    admin.initializeApp();
}

const db = admin.firestore();
const storage = admin.storage();

export { db, storage };
