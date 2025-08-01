

"use server";

import admin from 'firebase-admin';
import { getApps, cert } from 'firebase-admin/app';

// --- Vérification des variables d'environnement ---
// C'est la correction clé. On s'assure que toutes les variables nécessaires
// sont présentes avant de tenter d'initialiser Firebase Admin.

const hasRequiredEnvVars = 
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY;

if (hasRequiredEnvVars && !getApps().length) {
    const serviceAccount = {
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      // Remplacer les caractères d'échappement par des sauts de ligne
      privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    };

    try {
        admin.initializeApp({
            credential: cert(serviceAccount),
            storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        });
    } catch (error: any) {
        console.error("Erreur d'initialisation de Firebase Admin:", error.message);
        // Si l'initialisation échoue, on ne continue pas.
    }
} else if (!hasRequiredEnvVars) {
    console.error("--- VARIABLES D'ENVIRONNEMENT FIREBASE MANQUANTES ---");
    console.error("Veuillez définir NEXT_PUBLIC_FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, et FIREBASE_PRIVATE_KEY dans votre fichier .env.local");
    console.error("Les fonctionnalités back-end (actions) seront désactivées.");
}


// --- Exportations sécurisées ---
// Si l'initialisation a échoué ou n'a pas eu lieu, 
// ces exportations seront des objets vides ou lèveront une erreur contrôlée,
// évitant ainsi un crash de l'application.

const db = getApps().length ? admin.firestore() : null;
const storage = getApps().length ? admin.storage() : null;
const authAdmin = getApps().length ? admin.auth() : null;

// Fonction pour s'assurer que les exports ne sont pas nuls avant utilisation
function getDb() {
    if (!db) throw new Error("Firestore n'est pas initialisé. Vérifiez vos variables d'environnement.");
    return db;
}

function getStorage() {
    if (!storage) throw new Error("Storage n'est pas initialisé. Vérifiez vos variables d'environnement.");
    return storage;
}

function getAuthAdmin() {
    if (!authAdmin) throw new Error("Auth Admin n'est pas initialisé. Vérifiez vos variables d'environnement.");
    return authAdmin;
}


// On exporte les fonctions qui retournent les instances ou lèvent une erreur claire
export { 
    getDb as db, 
    getStorage as storage, 
    getAuthAdmin as authAdmin 
};
