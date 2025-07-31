
import admin from 'firebase-admin';
import { getApps, cert } from 'firebase-admin/app';

// IMPORTANT: Vous devez créer un fichier serviceAccountKey.json 
// via la console Firebase > Paramètres du projet > Comptes de service
// Et l'ajouter à la racine de votre projet.
// Assurez-vous aussi de l'ajouter à votre .gitignore !

const serviceAccount = {
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  // Remplacer les caractères d'échappement par des sauts de ligne
  privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
}

if (!getApps().length) {
  admin.initializeApp({
    credential: cert(serviceAccount),
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  });
}

const db = admin.firestore();
const storage = admin.storage();
const authAdmin = admin.auth();

export { db, storage, authAdmin };
