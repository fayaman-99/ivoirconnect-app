
import admin from 'firebase-admin';
import { getApps } from 'firebase-admin/app';
import fs from 'fs';
import path from 'path';
import { Category, CategoryWithProducts, EstablishmentSettings, Product } from './interfaces';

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


/**
 * Récupère les données d'un établissement (settings, categories, produits) par son slug.
 * CÔTÉ SERVEUR UNIQUEMENT
 * Retourne des objets Firestore bruts (avec Timestamps).
 */
export const getMenuDataBySlug = async (slug: string): Promise<{ settings: EstablishmentSettings | null, categories: CategoryWithProducts[], userId: string | null }> => {
    if (!slug) return { settings: null, categories: [], userId: null };

    const establishmentsRef = db.collection("establishments");
    const q = establishmentsRef.where("slug", "==", slug);
    const querySnapshot = await q.get();

    if (querySnapshot.empty) {
        return { settings: null, categories: [], userId: null };
    }

    const establishmentDoc = querySnapshot.docs[0];
    const userId = establishmentDoc.id;
    const settings = establishmentDoc.data() as EstablishmentSettings;

    // Récupérer les catégories
    const categoriesCol = db.collection(`establishments/${userId}/categories`).orderBy("createdAt", "asc");
    const categoriesSnapshot = await categoriesCol.get();
    const categoriesData = categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
    
    // Récupérer les produits
    const productsCol = db.collection(`establishments/${userId}/products`).orderBy("createdAt", "asc");
    const productsSnapshot = await productsCol.get();
    const productsData = productsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));

    // Grouper les produits par catégorie
    const categoryMap = new Map<string, Product[]>();
    productsData.forEach(p => {
        if (!categoryMap.has(p.categoryId)) {
            categoryMap.set(p.categoryId, []);
        }
        categoryMap.get(p.categoryId)!.push(p);
    });
    
    const categoriesWithProducts: CategoryWithProducts[] = categoriesData.map(cat => ({
        ...cat,
        products: categoryMap.get(cat.id) || []
    }));

    return { settings, categories: categoriesWithProducts, userId };
};


export { 
  admin,
  db, 
  storage, 
  authAdmin 
};

    