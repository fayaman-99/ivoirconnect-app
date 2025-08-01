
"use server";

import { revalidatePath } from "next/cache";
import { admin, db, storage, getMenuDataBySlug as getMenuDataBySlugFromAdmin } from "./firebase-admin";
import { Product, EstablishmentSettings, Category, Order, OrderItem } from "./interfaces";

type ProductFormData = Omit<Product, 'createdAt' | 'updatedAt' | 'userId'> & { 
    id?: string, 
    imageUrl?: string, 
    imagePath?: string 
};
type CategoryFormData = Omit<Category, 'id' | 'createdAt'>;
type OrderFormData = {
    customerName?: string;
    deliveryInfo: string;
    customerPhone?: string;
    paymentMethod: 'Espèce' | 'Mobile Money';
    items: OrderItem[];
};


// --- Helper pour la sérialisation ---
const serializeFirestoreObject = (doc: any) => {
    if (!doc) return doc;
    const data = { id: doc.id, ...doc.data() };
    for (const key in data) {
        if (data[key] instanceof admin.firestore.Timestamp) {
            // Convertit le timestamp en millisecondes
            data[key] = data[key].toMillis();
        }
    }
    return data;
};


// --- Helper ---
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
        .replace(/[^a-z0-9\s-]/g, '') // remove special chars
        .replace(/\s+/g, '-') // collapse whitespace and replace by -
        .replace(/-+/g, '-'); // collapse dashes
}

export async function saveProduct(formData: FormData, userId: string) {

    const imageFile = formData.get('imageFile') as File | null;
    const productDataJSON = formData.get('productData') as string;

    if (!productDataJSON) {
        return { error: "Les données du produit sont manquantes." };
    }
     if (!userId) {
        return { error: "L'ID de l'utilisateur est manquant." };
    }
    
    let productData: ProductFormData;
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
                    await storage.bucket().file(imagePath).delete();
                } catch (e: any) {
                    if (e.code !== 404) { 
                       console.warn("L'ancienne image n'a pas pu être supprimée :", e.message);
                    }
                }
            }
            
            const path = `products/${userId}/${Date.now()}_${imageFile.name}`;
            const bucketFile = storage.bucket().file(path);
            const buffer = Buffer.from(await imageFile.arrayBuffer());

            await bucketFile.save(buffer, {
                metadata: {
                    contentType: imageFile.type,
                },
            });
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

        if (imageUrl) {
            dataToSave.imageUrl = imageUrl;
            dataToSave.imagePath = imagePath;
        }
        
        if (!id) {
            dataToSave.createdAt = admin.firestore.FieldValue.serverTimestamp();
        }

        delete dataToSave.id;
        
        await docRef.set(dataToSave, { merge: true });
        
        revalidatePath('/dashboard/products');
        
        // Revalidate menu path using slug
        const establishmentSnap = await db.doc(`establishments/${userId}`).get();
        const slug = establishmentSnap.data()?.slug;
        if (slug) {
            revalidatePath(`/menu/${slug}`);
        }

        return { success: true, id: docId };

    } catch (err: any) {
        console.error("Erreur dans saveProductAction :", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}


export async function deleteProduct(productId: string, userId: string) {
    if (!productId || !userId) {
        return { error: "Les informations sont incomplètes pour supprimer le produit." };
    }
    
    const productRef = db.doc(`establishments/${userId}/products/${productId}`);

    try {
        const productSnap = await productRef.get();
        if (!productSnap.exists) {
            return { success: true };
        }
        const product = productSnap.data() as Product;

        // Utiliser imagePath pour la suppression, pas imageUrl
        if (product.imagePath) {
            try {
                await storage.bucket().file(product.imagePath).delete();
            } catch (error: any) {
                // Si le fichier n'existe pas, on ne lance pas d'erreur, on continue.
                if (error.code !== 404) {
                    console.error(`Impossible de supprimer l'image ${product.imagePath}, mais on continue:`, error);
                }
            }
        }
        
        await productRef.delete();
        
        revalidatePath('/dashboard/products');
        
        // Revalidate menu path using slug
        const establishmentSnap = await db.doc(`establishments/${userId}`).get();
        const slug = establishmentSnap.data()?.slug;
        if (slug) {
            revalidatePath(`/menu/${slug}`);
        }
        return { success: true };

    } catch (err: any) {
        console.error(`Erreur grave dans deleteProductAction pour le produit ${productId}:`, err);
        return { error: "Une erreur est survenue lors de la suppression du produit." };
    }
}

async function isSlugUnique(slug: string, currentUserId: string): Promise<boolean> {
    const query = db.collection('establishments').where('slug', '==', slug);
    const snapshot = await query.get();
    if (snapshot.empty) {
        return true;
    }
    // If a document with this slug exists, check if it's the current user's document
    return snapshot.docs.every(doc => doc.id === currentUserId);
}

export async function saveEstablishmentSettings(formData: FormData, userId: string) {
    const settingsJSON = formData.get('settings') as string;
    const logoFile = formData.get('logoFile') as File | null;
    
    if (!settingsJSON) {
        return { error: "Les données des paramètres sont manquantes." };
    }
    if (!userId) {
        return { error: "L'ID de l'utilisateur est manquant." };
    }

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

        // Slug generation logic
        // Only generate a new slug if the name has changed AND the name is not empty
        if (settingsData.name && currentData?.name !== settingsData.name) {
            let baseSlug = generateSlug(settingsData.name);
            let potentialSlug = baseSlug;
            let counter = 1;
            // Ensure slug uniqueness
            while (!(await isSlugUnique(potentialSlug, userId))) {
                potentialSlug = `${baseSlug}-${counter}`;
                counter++;
            }
            newSlug = potentialSlug;
        } else if (!currentData?.slug && settingsData.name) {
             // Case where a slug doesn't exist yet
            newSlug = generateSlug(settingsData.name);
        }

        if (logoFile && logoFile instanceof File) {
             if (!logoFile.type.startsWith("image/")) {
                throw new Error("Format de fichier non supporté. Seules les images sont autorisées pour le logo.");
            }
            if (currentData?.logoPath) {
                try {
                    await storage.bucket().file(currentData.logoPath).delete();
                } catch (e: any) {
                     if (e.code !== 404) {
                       console.warn("L'ancien logo n'a pas pu être supprimé :", e);
                    }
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

        revalidatePath('/dashboard/settings');
        if (currentData?.slug) {
            revalidatePath(`/menu/${currentData.slug}`);
        }
        if(newSlug && newSlug !== currentData?.slug) {
          revalidatePath(`/menu/${newSlug}`);
        }

        return { success: true, newLogoUrl: logoUrl, newSlug: newSlug };

    } catch (err: any) {
        console.error("Erreur dans saveEstablishmentSettingsAction :", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}


export async function saveCategory(categoryData: CategoryFormData, userId: string, categoryId?: string) {
    if (!userId) return { error: "L'ID de l'utilisateur est manquant." };
    if (!categoryData.name?.trim()) return { error: "Le nom de la catégorie ne peut pas être vide." };

    const docId = categoryId || db.collection(`establishments/${userId}/categories`).doc().id;
    const docRef = db.doc(`establishments/${userId}/categories/${docId}`);

    try {
        const dataToSave: any = {
            name: categoryData.name,
        }

        if (categoryId) { 
            await docRef.update(dataToSave);
        } else {
            dataToSave.createdAt = admin.firestore.FieldValue.serverTimestamp();
            await docRef.set(dataToSave);
        }

        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        
        // Revalidate menu path using slug
        const establishmentSnap = await db.doc(`establishments/${userId}`).get();
        const slug = establishmentSnap.data()?.slug;
        if (slug) {
            revalidatePath(`/menu/${slug}`);
        }
        
        return { success: true, id: docId };

    } catch (err: any) {
        console.error("Erreur dans saveCategoryAction :", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}

export async function deleteCategory(categoryId: string, userId: string) {
    if (!categoryId || !userId) {
        return { error: "Les informations sont incomplètes pour supprimer la catégorie." };
    }

    const categoryRef = db.doc(`establishments/${userId}/categories/${categoryId}`);
    const productsQuery = db.collection(`establishments/${userId}/products`).where('categoryId', '==', categoryId);

    try {
        const batch = db.batch();

        // 1. Suppression des produits et de leurs images
        const productsSnapshot = await productsQuery.get();
        if (!productsSnapshot.empty) {
            const imageDeletionPromises: Promise<any>[] = [];

            productsSnapshot.docs.forEach(doc => {
                const product = doc.data() as Product;
                // Ajouter la suppression de l'image aux promesses
                if (product.imagePath) {
                    const imageRef = storage.bucket().file(product.imagePath);
                    imageDeletionPromises.push(imageRef.delete().catch(err => {
                        // On ne bloque pas si l'image n'existe pas, on log l'erreur pour les autres cas
                        if (err.code !== 404) console.error(`Failed to delete image ${product.imagePath}:`, err);
                    }));
                }
                // Ajouter la suppression du document produit au batch
                batch.delete(doc.ref);
            });
            // Attendre que toutes les suppressions d'images soient terminées
            await Promise.all(imageDeletionPromises);
        }
        
        // 2. Suppression de la catégorie
        batch.delete(categoryRef);

        // 3. Exécuter le batch
        await batch.commit();

        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        
        const establishmentSnap = await db.doc(`establishments/${userId}`).get();
        const slug = establishmentSnap.data()?.slug;
        if (slug) {
            revalidatePath(`/menu/${slug}`);
        }

        return { success: true };

    } catch (err: any) {
        console.error(`Erreur grave dans deleteCategoryAction pour la catégorie ${categoryId}:`, err);
        return { error: "Une erreur est survenue lors de la suppression de la catégorie et de ses produits." };
    }
}


export async function saveOrder(orderData: OrderFormData, userId: string) {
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
        revalidatePath('/dashboard');
        return { success: true, orderId: docRef.id };
    } catch (err: any) {
        console.error("Erreur dans saveOrderAction :", err);
        return { error: err.message || "Une erreur inconnue est survenue lors de la création de la commande." };
    }
}

export async function updateOrderStatus(orderId: string, newStatus: Order['status'], userId: string) {
    if (!orderId || !newStatus || !userId) {
        return { error: "Les informations sont incomplètes pour mettre à jour le statut." };
    }

    const orderRef = db.doc(`establishments/${userId}/orders/${orderId}`);

    try {
        await orderRef.update({ status: newStatus });
        revalidatePath('/dashboard');
        return { success: true };
    } catch (err: any) {
        console.error(`Erreur dans updateOrderStatusAction pour la commande ${orderId}:`, err);
        return { error: "Une erreur est survenue lors de la mise à jour du statut." };
    }
}

/**
 * Récupère les données d'un établissement pour le menu public et s'assure qu'elles sont sérialisables.
 */
export async function getSerializableMenuDataBySlug(slug: string) {
    const { settings, categories, userId } = await getMenuDataBySlugFromAdmin(slug);

    if (!settings || !userId) {
        return { settings: null, categories: [], userId: null };
    }

    // Helper pour convertir un timestamp en toute sécurité
    const toMillis = (timestamp: any): number | null => {
        if (timestamp && typeof timestamp.toMillis === 'function') {
            return timestamp.toMillis();
        }
        return null;
    };

    const serializableSettings = { ...settings };
    const serializableCategories = categories.map(category => ({
        ...category,
        createdAt: toMillis(category.createdAt),
        products: category.products.map(product => ({
            ...product,
            createdAt: toMillis(product.createdAt),
            updatedAt: toMillis(product.updatedAt)
        }))
    }));
    
    return { 
        settings: serializableSettings, 
        categories: serializableCategories, 
        userId 
    };
}

    

    