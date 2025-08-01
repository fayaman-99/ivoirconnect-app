
"use server";

import admin from 'firebase-admin';
import { getApps, cert } from 'firebase-admin/app';

// --- Vérification des variables d'environnement ---
// On s'assure que toutes les variables nécessaires sont présentes.
const serviceAccountConfig = {
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY,
};

const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;

const hasRequiredEnvVars =
  serviceAccountConfig.projectId &&
  serviceAccountConfig.clientEmail &&
  serviceAccountConfig.privateKey &&
  storageBucket;

if (hasRequiredEnvVars && !getApps().length) {
    try {
        admin.initializeApp({
            credential: cert({
                projectId: serviceAccountConfig.projectId,
                clientEmail: serviceAccountConfig.clientEmail,
                // Remplacer les caractères d'échappement par des sauts de ligne pour la clé privée
                privateKey: serviceAccountConfig.privateKey.replace(/\\n/g, '\n'),
            }),
            storageBucket: storageBucket,
        });
    } catch (error: any) {
        console.error("Erreur d'initialisation de Firebase Admin:", error.message);
    }
} else if (!hasRequiredEnvVars && process.env.NODE_ENV !== 'production') {
    // Affiche une erreur détaillée en développement si les variables sont manquantes.
    console.error("--- VARIABLES D'ENVIRONNEMENT FIREBASE MANQUANTES ---");
    const missingKeys = Object.entries({
        'NEXT_PUBLIC_FIREBASE_PROJECT_ID': serviceAccountConfig.projectId,
        'FIREBASE_CLIENT_EMAIL': serviceAccountConfig.clientEmail,
        'FIREBASE_PRIVATE_KEY': serviceAccountConfig.privateKey,
        'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET': storageBucket,
    }).filter(([, value]) => !value).map(([key]) => key);
    
    console.error(`Veuillez vérifier et définir les variables suivantes dans votre fichier .env.local : ${missingKeys.join(', ')}`);
    console.error("Les fonctionnalités back-end (actions) seront désactivées.");
}


// --- Exportations sécurisées ---
// Si l'initialisation a échoué ou n'a pas eu lieu, 
// ces fonctions lèveront une erreur contrôlée.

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
