
import { db, storage } from './firebase-admin';
import { EstablishmentSettings, Category, Product, CategoryWithProducts } from "./interfaces";

const toMillis = (timestamp: any): number | null => {
    if (!timestamp) return null;
    if (timestamp && typeof timestamp.toMillis === 'function') {
        return timestamp.toMillis();
    }
    if(typeof timestamp === 'number') return timestamp; 
    return null;
};

export const getSerializableMenuDataBySlug = async (slug: string) => {
    const establishmentsRef = db.collection('establishments');
    const q = establishmentsRef.where('slug', '==', slug).limit(1);
    
    let snapshot;
    try {
        snapshot = await q.get();
    } catch (error) {
        console.error("ERREUR FIRESTORE - getSerializableMenuDataBySlug (establishments):", error);
        return { settings: null, initialCategories: [], userId: null };
    }


    if (snapshot.empty) {
        return { settings: null, initialCategories: [], userId: null };
    }

    const establishmentDoc = snapshot.docs[0];
    const settings = establishmentDoc.data() as EstablishmentSettings;
    const userId = establishmentDoc.id;

    try {
        const categoriesRef = db.collection(`establishments/${userId}/categories`);
        const categoriesQuery = categoriesRef.orderBy("createdAt", "asc");
        const categoriesSnapshot = await categoriesQuery.get();
        const categories: Category[] = categoriesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Category));

        const productsRef = db.collection(`establishments/${userId}/products`);
        const productsQuery = productsRef.orderBy("createdAt", "asc");
        const productsSnapshot = await productsQuery.get();
        const products: Product[] = productsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Product));

        const categoryMap = new Map<string, Product[]>();
        products.forEach(p => {
            if (!p.categoryId) return;
            if (!categoryMap.has(p.categoryId)) {
                categoryMap.set(p.categoryId, []);
            }
            categoryMap.get(p.categoryId)!.push(p);
        });

        const categoriesWithProducts = categories.map(cat => ({
            ...cat,
            products: categoryMap.get(cat.id) || []
        }));

        const serializableSettings = {
            ...settings,
        };

        const serializableCategories = categoriesWithProducts.map(category => ({
            ...category,
            createdAt: toMillis(category.createdAt),
            products: category.products.map(product => ({
                ...product,
                createdAt: toMillis(product.createdAt),
                updatedAt: toMillis(product.updatedAt),
            }))
        }));
        
        return {
            settings: serializableSettings,
            initialCategories: serializableCategories,
            userId: userId
        };

    } catch (error) {
        console.error(`ERREUR FIRESTORE - getSerializableMenuDataBySlug (user: ${userId}):`, error);
        return {
            settings: { ...settings },
            initialCategories: [],
            userId: userId
        };
    }
};

export async function deleteCategoryAndProducts(categoryId: string, userId: string): Promise<void> {
    const productsSnapshot = await db.collection(`establishments/${userId}/products`).where('categoryId', '==', categoryId).get();
    
    if (!productsSnapshot.empty) {
        for (const doc of productsSnapshot.docs) {
            const product = doc.data() as Product;
            if (product.imagePath) {
                try {
                    await storage.bucket().file(product.imagePath).delete();
                } catch (error: any) {
                    if (error.code !== 404) {
                        console.error(`Impossible de supprimer l'image ${product.imagePath} du produit ${doc.id}. Erreur:`, error);
                    }
                }
            }
        }
    }

    const batch = db.batch();

    productsSnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
    });

    const categoryRef = db.doc(`establishments/${userId}/categories/${categoryId}`);
    batch.delete(categoryRef);

    await batch.commit();
}

export const isSlugUnique = async (slug: string, currentUserId: string): Promise<boolean> => {
    const query = db.collection('establishments').where('slug', '==', slug);
    const snapshot = await query.get();
    if (snapshot.empty) {
        return true;
    }
    return snapshot.docs.every(doc => doc.id === currentUserId);
};
