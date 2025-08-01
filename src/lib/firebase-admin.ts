
import admin from 'firebase-admin';
import { getApps } from 'firebase-admin/app';

// --- Environment Variable Check ---
const requiredEnvVars = {
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
};

const missingEnvVars = Object.entries(requiredEnvVars)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingEnvVars.length > 0) {
  const errorMessage = `--- ERREUR CRITIQUE: VARIABLES D'ENVIRONNEMENT MANQUANTES ---
Le serveur n'a pas pu démarrer car les variables suivantes ne sont pas définies dans votre fichier .env.local :
- ${missingEnvVars.join('\n- ')}
L'application ne peut pas fonctionner sans elles.`;
  throw new Error(errorMessage);
}


// --- Firebase Initialization ---
// Ne pas passer d'options à initializeApp() permet à Firebase de détecter
// automatiquement les credentials dans l'environnement App Hosting.
if (getApps().length === 0) {
    admin.initializeApp();
    console.log("Firebase Admin SDK initialisé pour App Hosting.");
}

const db = admin.firestore();
const storage = admin.storage();

export { db, storage };
