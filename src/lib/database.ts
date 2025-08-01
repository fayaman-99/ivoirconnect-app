
import { doc, getDoc, setDoc, collection, getDocs, query, where, orderBy, updateDoc } from "firebase/firestore";
import { getFirestore } from "firebase/firestore";
import { app } from "./firebase"; // client-side firebase

// Get client-side instances
const db = getFirestore(app);


// --- Interfaces ---
export interface EstablishmentSettings {
    name: string;
    description: string;
    hours: string;
    whatsappNumber?: string;
    logoUrl?: string;
    logoPath?: string;
    slug?: string;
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
    isOutOfStock?: boolean; // Rupture de stock
    createdAt: any; // Firestore Timestamp
    updatedAt?: any;
    userId: string;
}

export interface CategoryWithProducts extends Category {
    products: Product[];
}

export interface OrderItem {
    productId: string;
    name: string;
    quantity: number;
    price: number;
}

export interface Order {
    id: string;
    createdAt: any; // Firestore Timestamp
    customerName?: string;
    deliveryInfo: string; // Adresse ou N° de Table
    customerPhone?: string;
    paymentMethod: 'Espèce' | 'Mobile Money';
    items: OrderItem[];
    total: number;
    status: 'pending' | 'completed' | 'cancelled';
    userId: string;
}

// --- Helper Functions ---
export const generateSlug = (name: string) => {
    return name
        .toLowerCase()
        .trim()
        .replace(/[éèêë]/g, 'e')
        .replace(/[àâä]/g, 'a')
        .replace(/[ôö]/g, 'o')
        .replace(/[ùûü]/g, 'u')
        .replace(/[ç]/g, 'c')
        .replace(/[^a-z0-9\s-]/g, '') // remove special chars
        .replace(/\s+/g, '-') // collapse whitespace and replace by -
        .replace(/-+/g, '-'); // collapse dashes
}

// --- Fonctions pour l'établissement ---

/**
 * Crée un document initial pour un nouvel établissement.
 * C'est utilisé quand un utilisateur se connecte pour la première fois.
 */
export const createInitialEstablishment = async (userId: string): Promise<EstablishmentSettings> => {
    const docRef = doc(db, "establishments", userId);
    const initialName = "Mon Établissement";
    const initialData: EstablishmentSettings = {
        name: initialName,
        description: "",
        hours: "",
        whatsappNumber: "",
        logoUrl: "",
        logoPath: "",
        slug: generateSlug(initialName) + '-' + userId.substring(0, 5),
    };
    await setDoc(docRef, initialData);
    return initialData;
};

/**
 * Récupère les paramètres d'un établissement par son ID.
 * Si l'établissement n'existe pas dans Firestore, il est créé à la volée.
 */
export const getEstablishmentSettings = async (userId: string): Promise<EstablishmentSettings | null> => {
    if (!userId) return null
    const docRef = doc(db, "establishments", userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists) {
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

/**
 * Récupère les données d'un établissement (settings, categories, produits) par son slug.
 */
export const getMenuDataBySlug = async (slug: string): Promise<{ settings: EstablishmentSettings | null, categories: CategoryWithProducts[], userId: string | null }> => {
    if (!slug) return { settings: null, categories: [], userId: null };

    const establishmentsRef = collection(db, "establishments");
    const q = query(establishmentsRef, where("slug", "==", slug));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        return { settings: null, categories: [], userId: null };
    }

    const establishmentDoc = querySnapshot.docs[0];
    const userId = establishmentDoc.id;
    const settings = establishmentDoc.data() as EstablishmentSettings;

    const categories = await getCategoriesAndProducts(userId);
    
    return { settings, categories, userId };
};


// --- Fonctions pour les Catégories et Produits ---

/**
 * Récupère toutes les catégories pour un utilisateur donné.
 */
export const getCategories = async (userId: string): Promise<Category[]> => {
    if (!userId) return [];
    const categoriesCol = collection(db, "establishments", userId, "categories");
    const categoriesQuery = query(categoriesCol, orderBy("createdAt", "asc"));
    const categoriesSnapshot = await getDocs(categoriesQuery);
    return categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
};


/**
 * Récupère toutes les catégories et tous les produits associés, groupés par catégorie.
 * Trie les catégories et les produits par date de création.
 */
export const getCategoriesAndProducts = async (userId: string): Promise<CategoryWithProducts[]> => {
    if (!userId) return [];
    
    // 1. Récupérer les catégories, triées par date de création
    const categories = await getCategories(userId);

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
    if (docSnap.exists) {
        return { id: docSnap.id, ...docSnap.data() } as Product;
    }
    return null;
};

// --- Fonctions pour les Commandes ---

/**
 * Récupère toutes les commandes pour un utilisateur donné.
 */
export const getOrders = async (userId: string): Promise<Order[]> => {
    if (!userId) return [];
    const ordersCol = collection(db, "establishments", userId, "orders");
    const ordersQuery = query(ordersCol, orderBy("createdAt", "desc"));
    const ordersSnapshot = await getDocs(ordersQuery);
    return ordersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
};

/**
 * Met à jour le statut d'une commande.
 */
export const updateOrderStatus = async (userId: string, orderId: string, status: Order['status']): Promise<void> => {
    const orderRef = doc(db, "establishments", userId, "orders", orderId);
    await updateDoc(orderRef, { status });
};
