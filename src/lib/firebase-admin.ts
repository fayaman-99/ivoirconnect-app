
import admin from 'firebase-admin';
import { getApps } from 'firebase-admin/app';
import fs from 'fs';
import path from 'path';

const requiredEnvVars = {
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  googleAppCredentials: process.env.GOOGLE_APPLICATION_CREDENTIALS,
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

if (getApps().length === 0) {
    try {
        const credentialsPath = path.resolve(process.cwd(), requiredEnvVars.googleAppCredentials!);
        if (!fs.existsSync(credentialsPath)) {
            throw new Error(`Le fichier de clé de service n'a pas été trouvé au chemin spécifié : ${credentialsPath}. Assurez-vous que le chemin dans GOOGLE_APPLICATION_CREDENTIALS est correct.`);
        }
        
        const serviceAccount = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));

        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
            storageBucket: requiredEnvVars.storageBucket,
        });
        console.log("Firebase Admin SDK initialisé avec succès via le fichier de clé de service.");

    } catch (error: any) {
        console.error("Erreur critique d'initialisation de Firebase Admin:", error.message);
        throw new Error(`L'initialisation de Firebase Admin a échoué. Vérifiez la validité de votre fichier de clé de service et le chemin dans la variable d'environnement GOOGLE_APPLICATION_CREDENTIALS.`);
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
