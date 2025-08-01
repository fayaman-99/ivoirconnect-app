
import admin from 'firebase-admin';
import { getApps } from 'firebase-admin/app';

// --- Environment Variable Check ---
// Cette variable est essentielle pour le stockage (Storage)
const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;

if (!storageBucket) {
  const errorMessage = `--- ERREUR CRITIQUE: VARIABLE D'ENVIRONNEMENT MANQUANTE ---
Le serveur n'a pas pu démarrer car la variable suivante n'est pas définie :
- NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
L'application ne peut pas fonctionner sans elle. Assurez-vous qu'elle est dans votre .env.local`;
  throw new Error(errorMessage);
}


// --- Firebase Initialization ---
// Sur App Hosting, les credentials sont automatiquement injectés par l'environnement.
// Il ne faut donc pas passer d'objet de configuration à initializeApp().
if (getApps().length === 0) {
    admin.initializeApp();
    console.log("Firebase Admin SDK initialisé pour App Hosting.");
}

const db = admin.firestore();
const storage = admin.storage();

export { db, storage };
