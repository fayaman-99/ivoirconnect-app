
"use server";

import admin from 'firebase-admin';
import { getApps, cert } from 'firebase-admin/app';

// Note: La méthode d'authentification a été changée pour utiliser
// la variable d'environnement GOOGLE_APPLICATION_CREDENTIALS.
// Cela simplifie la configuration et évite les problèmes de formatage de la clé privée.
// L'utilisateur doit créer un fichier .env.local avec :
// GOOGLE_APPLICATION_CREDENTIALS="./chemin/vers/le/fichier-de-cle.json"

const requiredEnvVars = {
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
};

const missingEnvVars = Object.entries(requiredEnvVars)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingEnvVars.length > 0) {
  const errorMessage = `--- ERREUR CRITIQUE: VARIABLES D'ENVIRONNEMENT FIREBASE MANQUANTES ---
Le serveur n'a pas pu démarrer car les variables suivantes ne sont pas définies dans votre fichier .env.local :
- ${missingEnvVars.join('\n- ')}
L'application ne peut pas fonctionner sans elles.`;

  throw new Error(errorMessage);
}


if (getApps().length === 0) {
    try {
      // Le SDK Admin trouvera et utilisera automatiquement les credentials
      // depuis la variable d'environnement GOOGLE_APPLICATION_CREDENTIALS.
      admin.initializeApp({
        storageBucket: requiredEnvVars.storageBucket,
      });
      console.log("Firebase Admin SDK initialisé avec succès via GOOGLE_APPLICATION_CREDENTIALS.");
    } catch (error: any) {
      console.error("Erreur critique d'initialisation de Firebase Admin:", error.message);
      throw new Error(`L'initialisation de Firebase Admin a échoué. Vérifiez la validité de votre fichier de clés de service et le chemin dans la variable d'environnement GOOGLE_APPLICATION_CREDENTIALS.`);
    }
}

const db = admin.firestore();
const storage = admin.storage();
const authAdmin = admin.auth();


export { 
  admin,
  db, 
  storage, 
  authAdmin 
};
