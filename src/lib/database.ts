
import { doc, getDoc, setDoc, addDoc, collection, getDocs, query, where, orderBy, writeBatch, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import { uploadProductImage, deleteFileByPath } from "./storage";

// --- Interfaces ---
export interface EstablishmentSettings {
    name: string;
    description: string;
    hours: string;
    logoUrl?: string;
    logoPath?: string;
}

export interface Category {
    id: string;
    name: string;
    createdAt: any; // Firestore Timestamp
}

export interface Product {
    id: string;
    name: string;
    description: string;
    price: number;
    categoryId: string;
    imageUrl?: string;
    imagePath?: string;
    createdAt: any; // Firestore Timestamp
}

export interface CategoryWithProducts extends Category {
    products: Product[];
}


// --- Fonctions pour l'établissement ---

/**
 * Crée un document initial pour un nouvel établissement.
 * C'est utilisé quand un utilisateur se connecte pour la première fois.
 */
export const createInitialEstablishment = async (userId: string): Promise<EstablishmentSettings> => {
    const docRef = doc(db, "establishments", userId);
    const initialData: EstablishmentSettings = {
        name: "Mon Établissement", // Nom par défaut
        description: "",
        hours: "",
        logoUrl: "",
        logoPath: "",
    };
    await setDoc(docRef, initialData);
    return initialData;
};


export const saveEstablishmentSettings = async (
    userId: string, 
    settings: { name: string; description: string; hours: string; logoFile: File | null }
): Promise<{ newLogoUrl?: string }> => {
    const docRef = doc(db, "establishments", userId);

    try {
        const docSnap = await getDoc(docRef);
        const currentData = docSnap.exists() ? docSnap.data() : null;
        
        const oldLogoPath = currentData?.logoPath;

        let newLogoUrl = currentData?.logoUrl;
        let newLogoPath = currentData?.logoPath;

        if (settings.logoFile) {
            // Pour la simplicité, nous utilisons la même fonction que pour les produits,
            // mais nous pourrions en créer une dédiée `uploadLogoImage` si les chemins doivent différer.
            const { url, path } = await uploadProductImage(userId, settings.logoFile, 'logos');
            newLogoUrl = url;
            newLogoPath = path;

            if (oldLogoPath && oldLogoPath !== newLogoPath) {
                try {
                    await deleteFileByPath(oldLogoPath);
                } catch (error) {
                    console.error("Impossible de supprimer l'ancien logo :", error);
                }
            }
        }

        const dataToSave: EstablishmentSettings = {
            name: settings.name,
            description: settings.description,
            hours: settings.hours,
            logoUrl: newLogoUrl,
            logoPath: newLogoPath,
        };
        
        await setDoc(docRef, dataToSave, { merge: true });
        
        return { newLogoUrl: newLogoUrl };

    } catch (error) {
        console.error("Erreur lors de la sauvegarde des paramètres :", error);
        throw error;
    }
};

/**
 * Récupère les paramètres d'un établissement.
 * Si l'établissement n'existe pas dans Firestore, il est créé à la volée.
 */
export const getEstablishmentSettings = async (userId: string): Promise<EstablishmentSettings | null> => {
    if (!userId) return null
    const docRef = doc(db, "establishments", userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        return docSnap.data() as EstablishmentSettings;
    } else {
        try {
            console.log(`Création du document initial pour l'utilisateur ${userId}`);
            const initialSettings = await createInitialEstablishment(userId);
            return initialSettings;
        } catch (error) {
             console.error("Erreur lors de la création du document initial pour l'utilisateur:", error);
            return null;
        }
    }
};


// --- Fonctions pour les Catégories et Produits ---

/**
 * Ajoute une nouvelle catégorie pour un établissement.
 * Utilise un serverTimestamp pour trier par ordre de création.
 */
export const addCategory = async (userId: string, name: string): Promise<string> => {
    if (!userId || !name) throw new Error("User ID and category name are required.");
    
    const categoriesCol = collection(db, "establishments", userId, "categories");
    
    const dataToSave = {
        name: name,
        createdAt: serverTimestamp() // Utilise l'horodatage du serveur pour le tri
    };

    const docRef = await addDoc(categoriesCol, dataToSave);
    return docRef.id;
};

// Type pour les données du formulaire produit
export type ProductData = {
    name: string;
    description: string;
    price: number;
    categoryId: string;
    image: File | null; // Changé pour n'accepter qu'un seul fichier ou null
};

/**
 * Orchestre l'ajout d'un nouveau produit.
 * 1. Si une image est fournie, la téléverse.
 * 2. Sauvegarde les informations du produit (avec l'URL de l'image si elle existe) dans Firestore.
 */
export const addProduct = async (userId: string, productData: ProductData): Promise<string> => {
    if (!userId || !productData.categoryId || !productData.name || productData.price === undefined) {
        throw new Error("User ID, category ID, name, and price are required for a product.");
    }

    let imageUrl: string | undefined = undefined;
    let imagePath: string | undefined = undefined;

    // Séquence pour l'image :
    // 1. Vérifier si une image existe dans les données du formulaire.
    if (productData.image) {
        try {
            // 2. Si oui, appeler la fonction de téléversement et attendre le résultat.
            const uploadResult = await uploadProductImage(userId, productData.image, 'products');
            
            // 3. Si le téléversement réussit, stocker les informations de l'image.
            imageUrl = uploadResult.url;
            imagePath = uploadResult.path;

        } catch (error) {
             console.error("Échec du téléversement d'image, l'ajout du produit est annulé.", error);
            // Propage l'erreur pour qu'elle soit attrapée par le bloc catch dans le composant UI.
            throw new Error("Le téléversement de l'image a échoué. Le produit n'a pas été ajouté.");
        }
    }

    // 4. Construire l'objet à sauvegarder.
    const dataToSave: any = {
        name: productData.name,
        description: productData.description || "",
        price: productData.price,
        categoryId: productData.categoryId,
        createdAt: serverTimestamp()
    };

    // 5. N'ajouter les champs d'image que s'ils existent.
    if (imageUrl) {
        dataToSave.imageUrl = imageUrl;
        dataToSave.imagePath = imagePath;
    }
    
    // 6. Ajouter le document produit à Firestore.
    const productsCol = collection(db, "establishments", userId, "products");
    const docRef = await addDoc(productsCol, dataToSave);
    return docRef.id;
};


/**
 * Récupère toutes les catégories et tous les produits associés, groupés par catégorie.
 * Trie les catégories et les produits par date de création.
 */
export const getCategoriesAndProducts = async (userId: string): Promise<CategoryWithProducts[]> => {
    if (!userId) return [];
    
    // 1. Récupérer les catégories, triées par date de création
    const categoriesCol = collection(db, "establishments", userId, "categories");
    const categoriesQuery = query(categoriesCol, orderBy("createdAt", "asc"));
    const categoriesSnapshot = await getDocs(categoriesQuery);
    const categories = categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));

    // 2. Récupérer les produits, triés par leur date de création
    const productsCol = collection(db, "establishments", userId, "products");
    const productsQuery = query(productsCol, orderBy("createdAt", "asc"));
    const productsSnapshot = await getDocs(productsQuery);
    const products = productsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));

    // 3. Grouper les produits par catégorie
    const categoryMap = new Map<string, Product[]>();
    products.forEach(p => {
        if (!categoryMap.has(p.categoryId)) {
            categoryMap.set(p.categoryId, []);
        }
        categoryMap.get(p.categoryId)!.push(p);
    });

    // 4. Combiner les données
    const result: CategoryWithProducts[] = categories.map(cat => ({
        ...cat,
        products: categoryMap.get(cat.id) || []
    }));

    return result;
};

