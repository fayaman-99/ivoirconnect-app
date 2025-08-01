
"use server";

import admin from 'firebase-admin';
import { getApps, cert } from 'firebase-admin/app';

// --- Configuration et validation des variables d'environnement requises ---

const requiredEnvVars = {
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY,
};

const missingEnvVars = Object.entries(requiredEnvVars)
  .filter(([, value]) => !value)
  .map(([key]) => key);

// --- Point de rupture : Si une variable manque, on arrête TOUT avec une erreur claire ---

if (missingEnvVars.length > 0) {
  const errorMessage = `--- ERREUR CRITIQUE: VARIABLES D'ENVIRONNEMENT FIREBASE MANQUANTES ---
Le serveur n'a pas pu démarrer car les variables suivantes ne sont pas définies dans votre fichier .env.local :
- ${missingEnvVars.join('\n- ')}

Veuillez consulter la documentation ou le fichier README pour savoir comment les obtenir.
L'application ne peut pas fonctionner sans elles.`;

  throw new Error(errorMessage);
}

// --- Initialisation de Firebase Admin ---

if (getApps().length === 0) {
    try {
      // Nettoie la clé privée : supprime les guillemets et remplace les sauts de ligne
      const privateKey = requiredEnvVars.privateKey!
        .replace(/^"(.*)"$/, '$1') // Supprime les guillemets de début et de fin
        .replace(/\\n/g, '\n');    // Remplace les caractères d'échappement par des sauts de ligne

      admin.initializeApp({
        credential: cert({
          projectId: requiredEnvVars.projectId,
          clientEmail: requiredEnvVars.clientEmail,
          privateKey: privateKey,
        }),
        storageBucket: requiredEnvVars.storageBucket,
      });
      console.log("Firebase Admin SDK initialisé avec succès.");
    } catch (error: any) {
      console.error("Erreur critique d'initialisation de Firebase Admin:", error.message);
      // On propage l'erreur pour arrêter le processus si l'initialisation échoue
      throw new Error("L'initialisation de Firebase Admin a échoué. Vérifiez la validité de vos clés dans .env.local.");
    }
}

// --- Exportations des instances Firebase Admin ---
// Ces fonctions sont maintenant garanties de fonctionner si le code a passé le point de rupture.

const db = admin.firestore();
const storage = admin.storage();
const authAdmin = admin.auth();


export { 
  db, 
  storage, 
  authAdmin 
};
