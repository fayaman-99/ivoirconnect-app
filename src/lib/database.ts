
import { doc, getDoc, setDoc, addDoc, collection, getDocs, query, where, orderBy, writeBatch, serverTimestamp, deleteDoc } from "firebase/firestore";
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
    updatedAt?: any;
    userId: string;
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
            const { url, path } = await uploadProductImage(userId, settings.logoFile, 'logos');
            newLogoUrl = url;
            newLogoPath = path;

            if (oldLogoPath && oldLogoPath !== newLogoPath) {
                try {
                    await deleteFileByPath(oldLogoPath);
                } catch (error) {
                    console.warn("Impossible de supprimer l'ancien logo :", error);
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


/**
 * Récupère un seul produit par son ID.
 */
export const getProductById = async (userId: string, productId: string): Promise<Product | null> => {
    const docRef = doc(db, "establishments", userId, "products", productId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Product;
    }
    return null;
};

/**
 * Supprime un produit et son image associée de Storage.
 */
export const deleteProduct = async (userId: string, productId: string): Promise<void> => {
    const product = await getProductById(userId, productId);
    
    // Supprimer l'image si elle existe
    if (product?.imagePath) {
        await deleteFileByPath(product.imagePath);
    }
    
    // Supprimer le document du produit
    const docRef = doc(db, "establishments", userId, "products", productId);
    await deleteDoc(docRef);
};
