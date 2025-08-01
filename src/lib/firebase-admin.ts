
"use server";

import admin from 'firebase-admin';
import { getApps, cert } from 'firebase-admin/app';

// --- Configuration des variables d'environnement requises ---
const requiredEnvVars = {
  // Côté Client, mais requis pour l'initialisation du bucket
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  // Côté Serveur (Admin SDK)
  FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY,
};

const missingEnvVars = Object.entries(requiredEnvVars)
  .filter(([, value]) => !value)
  .map(([key]) => key);

// --- Initialisation de Firebase Admin ---
if (getApps().length === 0) {
  if (missingEnvVars.length > 0) {
    const errorMessage = `--- VARIABLES D'ENVIRONNEMENT FIREBASE MANQUANTES ---
Veuillez vérifier et définir les variables suivantes dans votre fichier .env.local :
- ${missingEnvVars.join('\n- ')}
Les fonctionnalités back-end (actions serveur) sont désactivées.`;
    
    // En développement, on affiche une erreur claire.
    if (process.env.NODE_ENV !== 'production') {
        console.error(errorMessage);
    }
    // En production, on log une erreur plus simple pour ne pas exposer de détails.
    else {
        console.error("Erreur de configuration du serveur Firebase. Contactez l'administrateur.");
    }
  } else {
    try {
      admin.initializeApp({
        credential: cert({
          projectId: requiredEnvVars.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
          clientEmail: requiredEnvVars.FIREBASE_CLIENT_EMAIL,
          // Remplacer les caractères d'échappement par des sauts de ligne
          privateKey: requiredEnvVars.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, '\n'),
        }),
        storageBucket: requiredEnvVars.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      });
    } catch (error: any) {
      console.error("Erreur critique d'initialisation de Firebase Admin:", error.message);
    }
  }
}

// --- Exportations sécurisées des instances Firebase ---
// Ces fonctions lèveront une erreur si l'initialisation a échoué.

const dbInstance = getApps().length ? admin.firestore() : null;
const storageInstance = getApps().length ? admin.storage() : null;
const authAdminInstance = getApps().length ? admin.auth() : null;

function getDb() {
  if (!dbInstance) throw new Error("Firestore n'est pas initialisé. Vérifiez vos variables d'environnement.");
  return dbInstance;
}

function getStorage() {
  if (!storageInstance) throw new Error("Storage n'est pas initialisé. Vérifiez vos variables d'environnement.");
  return storageInstance;
}

function getAuthAdmin() {
  if (!authAdminInstance) throw new Error("Auth Admin n'est pas initialisé. Vérifiez vos variables d'environnement.");
  return authAdminInstance;
}

export { 
  getDb as db, 
  getStorage as storage, 
  getAuthAdmin as authAdmin 
};
