
import { db, storage } from './firebase-admin';
import { Product, ProductData, EstablishmentSettings, Category, CategoryWithProducts } from './interfaces';
import { generateSlug } from './utils';
import { revalidatePath } from 'next/cache';

// --- Fonctions d'aide (privées au serveur) ---

const isSlugUnique = async (slug: string, currentUserId: string): Promise<boolean> => {
    const query = db.collection('establishments').where('slug', '==', slug);
    const snapshot = await query.get();
    if (snapshot.empty) {
        return true;
    }
    return snapshot.docs.every(doc => doc.id === currentUserId);
}

const getEstablishmentSlug = async (userId: string): Promise<string | null> => {
    try {
        const establishmentSnap = await db.doc(`establishments/${userId}`).get();
        if (establishmentSnap.exists) {
            return establishmentSnap.data()?.slug || null;
        }
        return null;
    } catch (error) {
        console.error("Erreur pour récupérer le slug:", error);
        return null;
    }
}

async function revalidatePublicMenu(userId: string) {
    const slug = await getEstablishmentSlug(userId);
    if (slug) {
        revalidatePath(`/menu/${slug}`);
    }
}


// --- LOGIQUE METIER SERVEUR ---

export const getSerializableMenuDataBySlug = async (slug: string) => {
    const establishmentsRef = db.collection('establishments');
    const q = establishmentsRef.where('slug', '==', slug);
    const snapshot = await q.get();

    if (snapshot.empty) {
        return { settings: null, initialCategories: [], userId: null };
    }

    const establishmentDoc = snapshot.docs[0];
    const settings = establishmentDoc.data() as EstablishmentSettings;
    const userId = establishmentDoc.id;

    const categoriesRef = db.collection('establishments', userId, 'categories');
    const categoriesQuery = categoriesRef.orderBy("createdAt", "asc");
    const categoriesSnapshot = await categoriesQuery.get();
    const categories: Category[] = categoriesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as Category));

    const productsRef = db.collection('establishments', userId, 'products');
     const productsQuery = productsRef.orderBy("createdAt", "asc");
    const productsSnapshot = await productsQuery.get();
    const products: Product[] = productsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as Product));

    const categoryMap = new Map<string, Product[]>();
    products.forEach(p => {
        if (!categoryMap.has(p.categoryId)) {
            categoryMap.set(p.categoryId, []);
        }
        categoryMap.get(p.categoryId)!.push(p);
    });

    const categoriesWithProducts: CategoryWithProducts[] = categories.map(cat => ({
        ...cat,
        products: categoryMap.get(cat.id) || []
    }));

    // Sérialisation des données pour le passage du serveur au client
    const toMillis = (timestamp: any): number | null => {
        if (!timestamp) return null;
        if (timestamp && typeof timestamp.toDate === 'function') {
            return timestamp.toDate().getTime();
        }
        if(typeof timestamp === 'number') return timestamp; // Already serialized
        return null;
    };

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
};

export async function saveProductInDb(formData: FormData, userId: string) {
    const imageFile = formData.get('imageFile') as File | null;
    const productDataJSON = formData.get('productData') as string;

    if (!productDataJSON) throw new Error("Les données du produit sont manquantes.");
    if (!userId) throw new Error("L'ID de l'utilisateur est manquant.");
    
    let productData: ProductData;
    try {
        productData = JSON.parse(productDataJSON);
    } catch(e) {
        throw new Error("Les données du produit sont mal formattées.");
    }

    const { id } = productData;
    let imageUrl = productData.imageUrl || "";
    let imagePath = productData.imagePath || "";

    if (imageFile) {
        if (id && imagePath) {
             try {
                await storage.bucket().file(imagePath).delete();
            } catch (e: any) {
                if (e.code !== 404) console.warn("L'ancienne image n'a pas pu être supprimée :", e.message);
            }
        }
        const path = `products/${userId}/${Date.now()}_${imageFile.name}`;
        const buffer = Buffer.from(await imageFile.arrayBuffer());
        await storage.bucket().file(path).save(buffer, { metadata: { contentType: imageFile.type } });
        imageUrl = storage.bucket().file(path).publicUrl();
        imagePath = path;
    }

    const docId = id || db.collection(`establishments/${userId}/products`).doc().id;
    const docRef = db.doc(`establishments/${userId}/products/${docId}`);

    const dataToSave = {
        ...productData,
        userId,
        price: Number(productData.price) || 0,
        isOutOfStock: productData.isOutOfStock || false,
        updatedAt: new Date(),
        imageUrl,
        imagePath,
    };
    if (!id) (dataToSave as any).createdAt = new Date();
    delete (dataToSave as any).id;
    
    await docRef.set(dataToSave, { merge: true });

    revalidatePath('/dashboard/products');
    await revalidatePublicMenu(userId);
    return { success: true, id: docId };
}

export async function deleteProductFromDb(productId: string, userId: string) {
    if (!productId || !userId) throw new Error("Les informations sont incomplètes pour supprimer le produit.");
    const productRef = db.doc(`establishments/${userId}/products/${productId}`);
    const productSnap = await productRef.get();

    if (productSnap.exists) {
        const product = productSnap.data() as Product;
        if (product.imagePath) {
            try {
                await storage.bucket().file(product.imagePath).delete();
            } catch (error: any) {
                if (error.code !== 404) console.error(`Impossible de supprimer l'image ${product.imagePath}, mais on continue:`, error);
            }
        }
        await productRef.delete();
    }
    
    revalidatePath('/dashboard/products');
    await revalidatePublicMenu(userId);
    return { success: true };
}


export async function saveEstablishmentSettingsInDb(formData: FormData, userId:string) {
    const settingsJSON = formData.get('settings') as string;
    const logoFile = formData.get('logoFile') as File | null;
    
    if (!settingsJSON) throw new Error("Les données des paramètres sont manquantes.");
    if (!userId) throw new Error("L'ID de l'utilisateur est manquant.");

    let settingsData: Omit<EstablishmentSettings, 'logoUrl' | 'logoPath' | 'slug'> = JSON.parse(settingsJSON);
    const docRef = db.doc(`establishments/${userId}`);
    const docSnap = await docRef.get();
    const currentData = docSnap.exists ? docSnap.data() as EstablishmentSettings : null;

    let logoUrl = currentData?.logoUrl || "";
    let logoPath = currentData?.logoPath || "";
    let newSlug = currentData?.slug || "";

    if (settingsData.name && (!currentData || currentData.name !== settingsData.name)) {
        let baseSlug = generateSlug(settingsData.name);
        let potentialSlug = baseSlug;
        let counter = 1;
        while (!(await isSlugUnique(potentialSlug, userId))) {
            potentialSlug = `${baseSlug}-${counter}`;
            counter++;
        }
        newSlug = potentialSlug;
    } else if (!currentData?.slug && settingsData.name) {
        newSlug = generateSlug(settingsData.name) + '-' + userId.substring(0,5);
    }

    if (logoFile) {
        if (currentData?.logoPath) {
            try {
                await storage.bucket().file(currentData.logoPath).delete();
            } catch (e: any) {
                 if (e.code !== 404) console.warn("L'ancien logo n'a pas pu être supprimé :", e);
            }
        }
        const path = `logos/${userId}/${Date.now()}_${logoFile.name}`;
        const buffer = Buffer.from(await logoFile.arrayBuffer());
        await storage.bucket().file(path).save(buffer, { metadata: { contentType: logoFile.type } });
        logoUrl = storage.bucket().file(path).publicUrl();
        logoPath = path;
    }

    const dataToSave = { ...settingsData, logoUrl, logoPath, slug: newSlug };
    await docRef.set(dataToSave, { merge: true });

    revalidatePath('/dashboard/settings');
    if (currentData && currentData.slug && newSlug && currentData.slug !== newSlug) {
         revalidatePath(`/menu/${currentData.slug}`);
    }
    if(newSlug) revalidatePath(`/menu/${newSlug}`);
 
    return { success: true, newLogoUrl: logoUrl, newSlug };
}

export async function saveCategoryInDb(name: string, userId: string, categoryId?: string) {
    if (!userId) throw new Error("L'ID de l'utilisateur est manquant.");
    if (!name.trim()) throw new Error("Le nom de la catégorie ne peut pas être vide.");

    const docId = categoryId || db.collection(`establishments/${userId}/categories`).doc().id;
    const docRef = db.doc(`establishments/${userId}/categories/${docId}`);
    const dataToSave: any = { name };

    if (categoryId) { 
        await docRef.update(dataToSave);
    } else {
        dataToSave.createdAt = new Date();
        await docRef.set(dataToSave);
    }

    revalidatePath('/dashboard/settings');
    revalidatePath('/dashboard/products');
    await revalidatePublicMenu(userId);
    return { success: true, id: docId };
}


export async function deleteCategoryAndProducts(categoryId: string, userId: string) {
    if (!categoryId || !userId) {
        throw new Error("Les informations sont incomplètes pour supprimer la catégorie.");
    }
    
    // 1. Récupérer tous les produits de la catégorie
    const productsQuery = db.collection(`establishments/${userId}/products`).where('categoryId', '==', categoryId);
    const productsSnapshot = await productsQuery.get();

    // 2. Supprimer les images et les documents des produits, un par un
    if (!productsSnapshot.empty) {
        for (const doc of productsSnapshot.docs) {
            const product = doc.data() as Product;
            
            // Supprimer l'image du storage si elle existe
            if (product.imagePath) {
                try {
                    await storage.bucket().file(product.imagePath).delete();
                } catch (err: any) {
                    // Ne pas bloquer si l'image n'existe pas
                    if (err.code !== 404) {
                        console.error(`Erreur suppression image ${product.imagePath}:`, err);
                    }
                }
            }
            // Supprimer le document produit
            await doc.ref.delete();
        }
    }

    // 3. Supprimer le document de la catégorie
    const categoryRef = db.doc(`establishments/${userId}/categories/${categoryId}`);
    await categoryRef.delete();

    // 4. Revalider les chemins
    revalidatePath('/dashboard/settings');
    revalidatePath('/dashboard/products');
    await revalidatePublicMenu(userId);

    return { success: true };
}
