
import { db, storage } from './firebase-admin';
import { EstablishmentSettings, Category, Product, CategoryWithProducts, Order, ContactFormData, CategoryData, ProductData } from "./interfaces";
import { generateSlug as slugify } from './utils';
import admin from 'firebase-admin';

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
    const categoryRef = db.doc(`establishments/${userId}/categories/${categoryId}`);
    const productsQuery = db.collection(`establishments/${userId}/products`).where('categoryId', '==', categoryId);

    try {
        const productsSnapshot = await productsQuery.get();
        const batch = db.batch();

        // Queue up all product deletions
        productsSnapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });

        // Queue up the category deletion
        batch.delete(categoryRef);

        // Commit the batch
        await batch.commit();

        // Asynchronously delete images from storage after DB operations are successful
        for (const doc of productsSnapshot.docs) {
            const product = doc.data() as Product;
            if (product.imagePath) {
                try {
                    await storage.bucket().file(product.imagePath).delete();
                } catch (error: any) {
                    if (error.code !== 404) {
                        console.error(`Could not delete image ${product.imagePath} for product ${doc.id}. This did not block the DB deletion. Error:`, error);
                    }
                }
            }
        }
    } catch (error) {
        console.error("Error during batched delete of category and products:", error);
        throw new Error("Une erreur est survenue lors de la suppression de la catégorie et de ses produits.");
    }
}


export async function isSlugUnique(slug: string, currentUserId: string): Promise<boolean> {
    const query = db.collection('establishments').where('slug', '==', slug);
    const snapshot = await query.get();
    if (snapshot.empty) {
        return true;
    }
    // If a document with this slug exists, it's only "unique" if it belongs to the current user.
    return snapshot.docs.every(doc => doc.id === currentUserId);
}

export async function getEstablishmentSlug(userId: string): Promise<string | undefined> {
    const docRef = db.doc(`establishments/${userId}`);
    const docSnap = await docRef.get();
    if (docSnap.exists) {
        return (docSnap.data() as EstablishmentSettings).slug;
    }
    return undefined;
}


// --- CRUD Functions ---

export async function saveProduct(formData: FormData, userId: string) {
    const imageFile = formData.get('imageFile') as File | null;
    const productDataJSON = formData.get('productData') as string;

    if (!productDataJSON) throw new Error("Les données du produit sont manquantes.");
    
    let productData: ProductData;
    try {
        productData = JSON.parse(productDataJSON);
    } catch (e) {
        throw new Error("Les données du produit sont mal formattées.");
    }

    const { id, ...restOfProductData } = productData;
    let imageUrl = productData.imageUrl || "";
    let imagePath = productData.imagePath || "";

    if (imageFile) {
        if (id && imagePath) {
            try {
                await storage.bucket().file(imagePath).delete();
            } catch (e: any) {
                if (e.code !== 404) console.warn("L'ancienne image n'a pas pu être supprimée:", e.message);
            }
        }
        const path = `products/${userId}/${Date.now()}_${imageFile.name}`;
        const bucketFile = storage.bucket().file(path);
        await bucketFile.save(Buffer.from(await imageFile.arrayBuffer()), { metadata: { contentType: imageFile.type } });
        await bucketFile.makePublic();
        imageUrl = bucketFile.publicUrl();
        imagePath = path;
    }

    const docId = id || db.collection(`establishments/${userId}/products`).doc().id;
    const docRef = db.doc(`establishments/${userId}/products/${docId}`);

    const dataToSave = {
        ...restOfProductData,
        userId,
        price: Number(productData.price) || 0,
        isOutOfStock: productData.isOutOfStock || false,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        imageUrl,
        imagePath,
    };
    if (!id) {
        (dataToSave as any).createdAt = admin.firestore.FieldValue.serverTimestamp();
    }

    await docRef.set(dataToSave, { merge: true });
    return { id: docId };
}

export async function deleteProduct(productId: string, userId: string) {
    const productRef = db.doc(`establishments/${userId}/products/${productId}`);
    const productSnap = await productRef.get();
    if (!productSnap.exists) {
        console.warn(`Product ${productId} not found for deletion.`);
        return;
    }
    const product = productSnap.data() as Product;
    if (product.imagePath) {
        try {
            await storage.bucket().file(product.imagePath).delete();
        } catch (error: any) {
            if (error.code !== 404) console.error(`Failed to delete image ${product.imagePath}:`, error);
        }
    }
    await productRef.delete();
}

export async function saveSettings(formData: FormData, userId: string) {
    const settingsJSON = formData.get('settings') as string;
    const logoFile = formData.get('logoFile') as File | null;
    if (!settingsJSON) throw new Error("Les données des paramètres sont manquantes.");
    
    let settingsData: Omit<EstablishmentSettings, 'logoUrl' | 'logoPath' | 'slug'> = JSON.parse(settingsJSON);

    const docRef = db.doc(`establishments/${userId}`);
    const docSnap = await docRef.get();
    const currentData = docSnap.exists ? docSnap.data() as EstablishmentSettings : null;

    let logoUrl = currentData?.logoUrl || "";
    let logoPath = currentData?.logoPath || "";
    let newSlug = currentData?.slug || "";
    let oldSlug = currentData?.slug;

    if (settingsData.name && (!currentData || currentData.name !== settingsData.name || !currentData.slug)) {
        let baseSlug = slugify(settingsData.name);
        let potentialSlug = baseSlug;
        let counter = 1;
        while (!(await isSlugUnique(potentialSlug, userId))) {
            potentialSlug = `${baseSlug}-${counter}`;
            counter++;
        }
        newSlug = potentialSlug;
    }

    if (logoFile) {
        if (currentData?.logoPath) {
            try {
                await storage.bucket().file(currentData.logoPath).delete();
            } catch (e: any) {
                if (e.code !== 404) console.warn("L'ancien logo n'a pas pu être supprimé:", e);
            }
        }
        const path = `logos/${userId}/${Date.now()}_${logoFile.name}`;
        const bucketFile = storage.bucket().file(path);
        await bucketFile.save(Buffer.from(await logoFile.arrayBuffer()), { metadata: { contentType: logoFile.type } });
        await bucketFile.makePublic();
        logoUrl = bucketFile.publicUrl();
        logoPath = path;
    }

    const dataToSave: Partial<EstablishmentSettings> = { ...settingsData, logoUrl, logoPath, slug: newSlug };
    await docRef.set(dataToSave, { merge: true });

    return { newLogoUrl: logoUrl, newSlug, oldSlug };
}


export async function saveCategory(categoryData: CategoryData, userId: string, categoryId?: string) {
    if (!categoryData.name?.trim()) throw new Error("Le nom de la catégorie ne peut pas être vide.");
    const docId = categoryId || db.collection(`establishments/${userId}/categories`).doc().id;
    const docRef = db.doc(`establishments/${userId}/categories/${docId}`);
    const dataToSave: any = { name: categoryData.name };
    if (!categoryId) {
        dataToSave.createdAt = admin.firestore.FieldValue.serverTimestamp();
    }
    await docRef.set(dataToSave, { merge: true });
    return { id: docId };
}


export async function saveOrder(orderData: Omit<Order, 'id' | 'createdAt' | 'status' | 'total'>, establishmentId: string) {
    if (!establishmentId) throw new Error("ID de l'établissement manquant.");
    if (!orderData.deliveryInfo) throw new Error("L'adresse de livraison ou le numéro de table est obligatoire.");
    if (!orderData.items || orderData.items.length === 0) throw new Error("La commande est vide.");
    
    const total = orderData.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const docRef = db.collection(`establishments/${establishmentId}/orders`).doc();
    const newOrder: Omit<Order, 'id'> = {
        ...orderData,
        total,
        status: 'pending',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await docRef.set(newOrder);
    return { orderId: docRef.id };
}

export async function updateOrderStatus(orderId: string, newStatus: Order['status'], userId: string) {
    if (!orderId || !newStatus || !userId) throw new Error("Informations incomplètes pour la mise à jour.");
    const orderRef = db.doc(`establishments/${userId}/orders/${orderId}`);
    await orderRef.update({ status: newStatus });
}

export async function submitContactRequest(data: ContactFormData) {
    if (!data.name || !data.email || !data.phone || !data.commerceName || !data.commerceType) {
        throw new Error("Veuillez remplir tous les champs obligatoires.");
    }
    const contactRequestRef = db.collection('contactRequests').doc();
    await contactRequestRef.set({
        ...data,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        status: 'pending',
    });
}

    