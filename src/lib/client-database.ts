
import { doc, getDoc, setDoc, collection, getDocs, query, orderBy } from "firebase/firestore";
import { getFirestore } from "firebase/firestore";
import { app } from "./firebase";
import { EstablishmentSettings, Category, Product, CategoryWithProducts } from "./interfaces";

const db = getFirestore(app);

const generateSlug = (name: string) => {
    if (!name) return '';
    return name
        .toLowerCase()
        .trim()
        .replace(/[éèêë]/g, 'e')
        .replace(/[àâä]/g, 'a')
        .replace(/[ôö]/g, 'o')
        .replace(/[ùûü]/g, 'u')
        .replace(/[ç]/g, 'c')
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}

export const createInitialEstablishment = async (userId: string): Promise<EstablishmentSettings> => {
    const docRef = doc(db, "establishments", userId);
    const initialName = "Mon Établissement";
    const initialSlug = generateSlug(initialName) + '-' + userId.substring(0, 5);
    const initialData: EstablishmentSettings = {
        name: initialName,
        description: "",
        hours: "",
        whatsappNumber: "",
        logoUrl: "",
        logoPath: "",
        slug: initialSlug,
    };
    await setDoc(docRef, initialData, { merge: true });
    return initialData;
};

export const getEstablishmentSettings = async (userId: string): Promise<EstablishmentSettings | null> => {
    if (!userId) return null
    const docRef = doc(db, "establishments", userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        return docSnap.data() as EstablishmentSettings;
    } else {
        try {
            const initialSettings = await createInitialEstablishment(userId);
            return initialSettings;
        } catch (error) {
            console.error("Erreur lors de la création du document initial pour l'utilisateur:", error);
            return null;
        }
    }
};

export const getCategories = async (userId: string): Promise<Category[]> => {
    if (!userId) return [];
    const categoriesCol = collection(db, "establishments", userId, "categories");
    const categoriesQuery = query(categoriesCol, orderBy("createdAt", "asc"));
    const categoriesSnapshot = await getDocs(categoriesQuery);
    return categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
};

export const getCategoriesAndProducts = async (userId: string): Promise<CategoryWithProducts[]> => {
    if (!userId) return [];
    
    const categories = await getCategories(userId);

    const productsCol = collection(db, "establishments", userId, "products");
    const productsQuery = query(productsCol, orderBy("createdAt", "asc"));
    const productsSnapshot = await getDocs(productsQuery);
    const products = productsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));

    const categoryMap = new Map<string, Product[]>();
    products.forEach(p => {
        if (!categoryMap.has(p.categoryId)) {
            categoryMap.set(p.categoryId, []);
        }
        categoryMap.get(p.categoryId)!.push(p);
    });

    const result: CategoryWithProducts[] = categories.map(cat => ({
        ...cat,
        products: categoryMap.get(cat.id) || []
    }));

    return result;
};
