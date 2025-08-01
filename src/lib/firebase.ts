
import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Vérification cruciale avant l'initialisation côté client
const missingClientEnvVars = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingClientEnvVars.length > 0) {
  const errorMessage = `--- ERREUR DE CONFIGURATION CLIENT FIREBASE ---
Les variables d'environnement suivantes sont manquantes pour le client :
- ${missingClientEnvVars.join('\n- ')}
Veuillez les ajouter à votre fichier .env.local. L'application ne peut pas communiquer avec Firebase sans elles.`;
   throw new Error(errorMessage);
}


// Initialize Firebase for the CLIENT
let app: FirebaseApp;

if (!getApps().length) {
    app = initializeApp(firebaseConfig);
} else {
    app = getApp();
}

const auth = getAuth(app);


export { app, auth };
