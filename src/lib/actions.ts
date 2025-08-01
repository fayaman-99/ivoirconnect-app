
"use server";

import { revalidatePath } from "next/cache";
import { Order } from "./interfaces";
import { db, storage } from './firebase-admin';
import { Category, EstablishmentSettings, Product } from './interfaces';
import { generateSlug } from './utils';
import admin from 'firebase-admin';

// --- Type Definitions ---
export type CategoryFormData = { name: string };
export type OrderFormData = {
    customerName?: string;
    deliveryInfo: string;
    customerPhone?: string;
    paymentMethod: 'Espèce' | 'Mobile Money';
    items: {
        productId: string;
        name: string;
        quantity: number;
        price: number;
    }[];
};
export interface ContactFormData {
  name: string;
  email: string;
  phone: string;
  commerceName: string;
  commerceType: string;
  message?: string;
}

type ProductData = Omit<Product, 'createdAt' | 'updatedAt' | 'userId' | 'id'> & { 
    id?: string, 
    imageUrl?: string, 
    imagePath?: string 
};
type CategoryData = Omit<Category, 'id' | 'createdAt'>;


// --- Helper Functions ---
const isSlugUnique = async (slug: string, currentUserId: string): Promise<boolean> => {
    const query = db.collection('establishments').where('slug', '==', slug);
    const snapshot = await query.get();
    if (snapshot.empty) {
        return true;
    }
    // S'il y a des documents, on s'assure qu'ils appartiennent tous à l'utilisateur actuel (cas d'une mise à jour sans changement de nom)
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

// --- Product Actions ---
export async function saveProductAction(formData: FormData, userId: string) {
    const imageFile = formData.get('imageFile') as File | null;
    const productDataJSON = formData.get('productData') as string;

    if (!productDataJSON) return { error: "Les données du produit sont manquantes." };
    if (!userId) return { error: "L'ID de l'utilisateur est manquant." };
    
    let productData: ProductData;
    try {
        productData = JSON.parse(productDataJSON);
    } catch(e) {
        return { error: "Les données du produit sont mal formattées."};
    }

    const { id } = productData;

    try {
        let imageUrl = productData.imageUrl || "";
        let imagePath = productData.imagePath || "";

        if (imageFile && imageFile instanceof File) {
            if (!imageFile.type.startsWith("image/")) {
                throw new Error("Format de fichier non supporté. Seules les images sont autorisées.");
            }
            if (id && imagePath) {
                 try {
                    // Supprimer l'ancienne image si elle existe
                    await storage.bucket().file(imagePath).delete();
                } catch (e: any) {
                    if (e.code !== 404) { // Ignorer l'erreur si le fichier n'existe pas
                       console.warn("L'ancienne image n'a pas pu être supprimée :", e.message);
                    }
                }
            }
            
            const path = `products/${userId}/${Date.now()}_${imageFile.name}`;
            const bucketFile = storage.bucket().file(path);
            const buffer = Buffer.from(await imageFile.arrayBuffer());

            await bucketFile.save(buffer, { metadata: { contentType: imageFile.type } });
            await bucketFile.makePublic();
            imageUrl = bucketFile.publicUrl();
            imagePath = path;
        }

        const docId = id || db.collection(`establishments/${userId}/products`).doc().id;
        const docRef = db.doc(`establishments/${userId}/products/${docId}`);

        const dataToSave: any = {
            ...productData,
            userId,
            price: Number(productData.price) || 0,
            isOutOfStock: productData.isOutOfStock || false,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };
        if (imageUrl) dataToSave.imageUrl = imageUrl;
        if (imagePath) dataToSave.imagePath = imagePath;
        if (!id) dataToSave.createdAt = admin.firestore.FieldValue.serverTimestamp();

        delete dataToSave.id; // Ne pas sauvegarder l'id dans le document lui-même
        
        await docRef.set(dataToSave, { merge: true });

        revalidatePath('/dashboard/products');
        await revalidatePublicMenu(userId);
        
        return { success: true, id: docId };

    } catch (err: any) {
        console.error("[SAVE_PRODUCT_ERROR]", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}

export async function deleteProductAction(productId: string, userId: string) {
    if (!productId || !userId) {
        return { error: "Les informations sont incomplètes pour supprimer le produit." };
    }
    
    const productRef = db.doc(`establishments/${userId}/products/${productId}`);

    try {
        const productSnap = await productRef.get();
        if (!productSnap.exists) {
            // Le produit n'existe déjà plus, on considère la suppression comme un succès
            return { success: true };
        }
        const product = productSnap.data() as Product;

        // Supprimer l'image associée s'il y en a une
        if (product.imagePath) {
            try {
                await storage.bucket().file(product.imagePath).delete();
            } catch (error: any) {
                // Ne pas bloquer la suppression du produit si l'image n'existe plus
                if (error.code !== 404) {
                    console.error(`Impossible de supprimer l'image ${product.imagePath}, mais on continue:`, error);
                }
            }
        }
        
        await productRef.delete();

        revalidatePath('/dashboard/products');
        await revalidatePublicMenu(userId);
        return { success: true };

    } catch (err: any) {
        console.error("[DELETE_PRODUCT_ERROR]", err);
        return { error: "Une erreur est survenue lors de la suppression du produit." };
    }
}

// --- Establishment Actions ---
export async function saveEstablishmentSettingsAction(formData: FormData, userId:string) {
    const settingsJSON = formData.get('settings') as string;
    const logoFile = formData.get('logoFile') as File | null;
    
    if (!settingsJSON) return { error: "Les données des paramètres sont manquantes." };
    if (!userId) return { error: "L'ID de l'utilisateur est manquant." };

    let settingsData: Omit<EstablishmentSettings, 'logoUrl' | 'logoPath' | 'slug'>;
    try {
        settingsData = JSON.parse(settingsJSON);
    } catch(e) {
        return { error: "Les données des paramètres sont mal formattées."};
    }

    try {
        const docRef = db.doc(`establishments/${userId}`);
        const docSnap = await docRef.get();
        const currentData = docSnap.exists ? docSnap.data() as EstablishmentSettings : null;

        let logoUrl = currentData?.logoUrl || "";
        let logoPath = currentData?.logoPath || "";
        let newSlug = currentData?.slug || "";

        // Générer un nouveau slug seulement si le nom change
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
            // Cas initial où le slug n'a jamais été créé
            newSlug = generateSlug(settingsData.name) + '-' + userId.substring(0,5);
        }

        if (logoFile && logoFile instanceof File) {
             if (!logoFile.type.startsWith("image/")) {
                throw new Error("Format de fichier non supporté. Seules les images sont autorisées pour le logo.");
            }
            // Supprimer l'ancien logo si il existe
            if (currentData?.logoPath) {
                try {
                    await storage.bucket().file(currentData.logoPath).delete();
                } catch (e: any) {
                     if (e.code !== 404) console.warn("L'ancien logo n'a pas pu être supprimé :", e);
                }
            }
            
            const path = `logos/${userId}/${Date.now()}_${logoFile.name}`;
            const bucketFile = storage.bucket().file(path);
            const buffer = Buffer.from(await logoFile.arrayBuffer());

            await bucketFile.save(buffer, { metadata: { contentType: logoFile.type } });
            await bucketFile.makePublic();
            logoUrl = bucketFile.publicUrl();
            logoPath = path;
        }

        const dataToSave: Partial<EstablishmentSettings> = {
            ...settingsData,
            logoUrl,
            logoPath,
            slug: newSlug,
        };

        await docRef.set(dataToSave, { merge: true });

        // Revalidation des chemins
        revalidatePath('/dashboard/settings');
        // Si l'ancien slug existait et est différent, on revalide aussi son chemin
        if (currentData && currentData.slug && newSlug && currentData.slug !== newSlug) {
             revalidatePath(`/menu/${currentData.slug}`);
        }
        if(newSlug) {
          revalidatePath(`/menu/${newSlug}`);
        }
     
        return { success: true, newLogoUrl: logoUrl, newSlug: newSlug, oldSlug: currentData?.slug };

    } catch (err: any) {
        console.error("[SAVE_SETTINGS_ERROR]", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}

// --- Category Actions ---
export async function saveCategoryAction(categoryData: CategoryData, userId: string, categoryId?: string) {
    if (!userId) return { error: "L'ID de l'utilisateur est manquant." };
    if (!categoryData.name?.trim()) return { error: "Le nom de la catégorie ne peut pas être vide." };

    const docId = categoryId || db.collection(`establishments/${userId}/categories`).doc().id;
    const docRef = db.doc(`establishments/${userId}/categories/${docId}`);

    try {
        const dataToSave: any = { name: categoryData.name };

        if (categoryId) { // Mise à jour
            await docRef.update(dataToSave);
        } else { // Création
            dataToSave.createdAt = admin.firestore.FieldValue.serverTimestamp();
            await docRef.set(dataToSave);
        }

        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        await revalidatePublicMenu(userId);
        
        return { success: true, id: docId };

    } catch (err: any) {
        console.error("[SAVE_CATEGORY_ERROR]", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}

export async function deleteCategoryAction(categoryId: string, userId: string) {
    if (!categoryId || !userId) return { error: "Les informations sont incomplètes pour supprimer la catégorie." };

    const categoryRef = db.doc(`establishments/${userId}/categories/${categoryId}`);
    const productsQuery = db.collection(`establishments/${userId}/products`).where('categoryId', '==', categoryId);

    try {
        const batch = db.batch();
        const productsSnapshot = await productsQuery.get();

        if (!productsSnapshot.empty) {
            const imageDeletionPromises: Promise<any>[] = [];
            productsSnapshot.docs.forEach(doc => {
                const product = doc.data() as Product;
                if (product.imagePath) {
                    const imageRef = storage.bucket().file(product.imagePath);
                    // On lance la suppression mais on ne bloque pas si elle échoue
                    imageDeletionPromises.push(imageRef.delete().catch(err => {
                        if (err.code !== 404) console.error(`Failed to delete image ${product.imagePath}:`, err);
                    }));
                }
                batch.delete(doc.ref);
            });
            await Promise.all(imageDeletionPromises);
        }
        
        batch.delete(categoryRef);
        await batch.commit();

        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        await revalidatePublicMenu(userId);

        return { success: true };

    } catch (err: any) {
        console.error("[DELETE_CATEGORY_ERROR]", err);
        return { error: "Une erreur est survenue lors de la suppression de la catégorie et de ses produits." };
    }
}

// --- Order Actions ---
export async function saveOrderAction(orderData: OrderFormData, userId: string) {
    if (!userId) return { error: "ID de l'établissement manquant." };
    if (!orderData.deliveryInfo) return { error: "L'adresse de livraison ou le numéro de table est obligatoire." };
    if (!orderData.items || orderData.items.length === 0) return { error: "La commande est vide." };
    
    const total = orderData.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const docRef = db.collection(`establishments/${userId}/orders`).doc();

    const newOrder: Omit<Order, 'id'> = {
        ...orderData,
        userId,
        total,
        status: 'pending',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    try {
        await docRef.set(newOrder);
        return { success: true, orderId: docRef.id };
    } catch (err: any) {
        console.error("[SAVE_ORDER_ERROR]", err);
        return { error: err.message || "Une erreur inconnue est survenue lors de la création de la commande." };
    }
}

export async function updateOrderStatusAction(orderId: string, newStatus: Order['status'], userId: string) {
    if (!orderId || !newStatus || !userId) {
        return { error: "Les informations sont incomplètes pour mettre à jour le statut." };
    }

    const orderRef = db.doc(`establishments/${userId}/orders/${orderId}`);
    try {
        await orderRef.update({ status: newStatus });
        revalidatePath('/dashboard');
        return { success: true };
    } catch (err: any) {
        console.error("[UPDATE_ORDER_STATUS_ERROR]", err);
        return { error: "Une erreur est survenue lors de la mise à jour du statut." };
    }
}


// --- Contact Form Action ---
export async function submitContactFormAction(data: ContactFormData): Promise<{ success: boolean; error?: string }> {
    try {
        const contactRequestRef = db.collection('contactRequests').doc();
        await contactRequestRef.set({
            ...data,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return { success: true };
    } catch (error: any) {
        console.error("Erreur lors de l'enregistrement de la demande de contact:", error);
        return { success: false, error: "Impossible d'enregistrer la demande de contact." };
    }
}


// --- Menu Public Data Fetching ---
// Helper pour convertir un timestamp Firestore en millisecondes pour la sérialisation
const toMillis = (timestamp: any): number | null => {
    if (!timestamp) return null;
    if (timestamp && typeof timestamp.toMillis === 'function') {
        return timestamp.toMillis();
    }
    // Si c'est déjà un nombre (déjà sérialisé), on le retourne
    if(typeof timestamp === 'number') return timestamp; 
    return null;
};


// Cette fonction est utilisée par la page serveur `/menu/[slug]/page.tsx`
export const getSerializableMenuDataBySlug = async (slug: string) => {
    const establishmentsRef = db.collection('establishments');
    const q = establishmentsRef.where('slug', '==', slug).limit(1);
    const snapshot = await q.get();

    if (snapshot.empty) {
        return { settings: null, initialCategories: [], userId: null };
    }

    const establishmentDoc = snapshot.docs[0];
    const settings = establishmentDoc.data() as EstablishmentSettings;
    const userId = establishmentDoc.id;

    // Récupérer les catégories et les produits en parallèle
    const categoriesPromise = db.collection(`establishments/${userId}/categories`).orderBy("createdAt", "asc").get();
    const productsPromise = db.collection(`establishments/${userId}/products`).orderBy("createdAt", "asc").get();

    const [categoriesSnapshot, productsSnapshot] = await Promise.all([categoriesPromise, productsPromise]);

    const categories: Category[] = categoriesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as Category));

    const products: Product[] = productsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as Product));

    // Organiser les produits par catégorie
    const categoryMap = new Map<string, Product[]>();
    products.forEach(p => {
        if (!p.categoryId) return; // Ignorer les produits sans catégorie
        if (!categoryMap.has(p.categoryId)) {
            categoryMap.set(p.categoryId, []);
        }
        categoryMap.get(p.categoryId)!.push(p);
    });

    const categoriesWithProducts = categories.map(cat => ({
        ...cat,
        products: categoryMap.get(cat.id) || []
    }));

    // Sérialisation des données pour le passage du serveur au client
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
