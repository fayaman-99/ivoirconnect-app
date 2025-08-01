

"use server";

import { revalidatePath } from "next/cache";
import { admin, db, storage } from "./firebase-admin";
import { Product, EstablishmentSettings, Category, Order, OrderItem } from "./database";
import { WriteBatch } from "firebase-admin/firestore";

// Type pour les données venant du formulaire
export type ProductFormData = Omit<Product, 'createdAt' | 'updatedAt' | 'userId'> & { 
    id?: string, 
    imageUrl?: string, 
    imagePath?: string 
};
export type CategoryFormData = Omit<Category, 'id' | 'createdAt'>;

export type OrderFormData = {
    customerName?: string;
    deliveryInfo: string;
    customerPhone?: string;
    paymentMethod: 'Espèce' | 'Mobile Money';
    items: OrderItem[];
};


export async function saveProductAction(formData: FormData, userId: string) {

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

            // Supprimer l'ancienne image si elle existe et qu'on en upload une nouvelle
            if (id && imagePath) {
                 try {
                    await storage.bucket().file(imagePath).delete();
                } catch (e: any) {
                    if (e.code !== 404) { // Ignorer si l'ancienne image n'existe pas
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
        revalidatePath(`/menu/${userId}`);

        return { success: true, id: docId };

    } catch (err: any) {
        console.error("Erreur dans saveProductAction :", err);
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
            console.warn(`Produit ${productId} non trouvé, suppression de la base de données ignorée.`);
            return { success: true }; 
        }

        const product = productSnap.data() as Product;

        // Étape 1: Supprimer l'image du stockage si elle existe
        if (product.imagePath) {
            try {
                await storage.bucket().file(product.imagePath).delete();
            } catch (error: any) {
                // On ne bloque pas si l'image n'est pas trouvée (code 404),
                // car cela ne doit pas empêcher la suppression du document.
                if (error.code !== 404) {
                    console.error(`Impossible de supprimer l'image ${product.imagePath} de Storage, mais on continue:`, error);
                }
            }
        }
        
        // Étape 2: Supprimer le document de la base de données
        await productRef.delete();
        
        revalidatePath('/dashboard/products');
        revalidatePath(`/menu/${userId}`);
        return { success: true };

    } catch (err: any) {
         console.error(`Erreur grave dans deleteProductAction pour le produit ${productId}:`, err);
        return { error: "Une erreur est survenue lors de la suppression du produit." };
    }
}

export async function saveEstablishmentSettingsAction(formData: FormData, userId: string) {
    const settingsJSON = formData.get('settings') as string;
    const logoFile = formData.get('logoFile') as File | null;
    
    if (!settingsJSON) {
        return { error: "Les données des paramètres sont manquantes." };
    }
    if (!userId) {
        return { error: "L'ID de l'utilisateur est manquant." };
    }

    let settingsData: Omit<EstablishmentSettings, 'logoUrl' | 'logoPath'>;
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

        const dataToSave: EstablishmentSettings = {
            ...settingsData,
            logoUrl,
            logoPath,
        };

        await docRef.set(dataToSave, { merge: true });

        revalidatePath('/dashboard/settings');
        revalidatePath(`/menu/${userId}`);

        return { success: true, newLogoUrl: logoUrl };

    } catch (err: any) {
        console.error("Erreur dans saveEstablishmentSettingsAction :", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}


export async function saveCategoryAction(categoryData: CategoryFormData, userId: string, categoryId?: string) {
    if (!userId) return { error: "L'ID de l'utilisateur est manquant." };
    if (!categoryData.name?.trim()) return { error: "Le nom de la catégorie ne peut pas être vide." };

    const docId = categoryId || db.collection(`establishments/${userId}/categories`).doc().id;
    const docRef = db.doc(`establishments/${userId}/categories/${docId}`);

    try {
        const dataToSave: any = {
            name: categoryData.name,
        }

        if (categoryId) { // Update
            await docRef.update(dataToSave);
        } else { // Create
            dataToSave.createdAt = admin.firestore.FieldValue.serverTimestamp();
            await docRef.set(dataToSave);
        }

        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        revalidatePath(`/menu/${userId}`);
        
        return { success: true, id: docId };

    } catch (err: any) {
        console.error("Erreur dans saveCategoryAction :", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}

export async function deleteCategoryAction(categoryId: string, userId: string) {
    if (!categoryId || !userId) {
        return { error: "Les informations sont incomplètes pour supprimer la catégorie." };
    }

    const categoryRef = db.doc(`establishments/${userId}/categories/${categoryId}`);
    const productsQuery = db.collection(`establishments/${userId}/products`).where('categoryId', '==', categoryId);

    try {
        const productsSnapshot = await productsQuery.get();
        if (productsSnapshot.empty) {
            // No products, just delete the category
            await categoryRef.delete();
            revalidatePath('/dashboard/settings');
            revalidatePath('/dashboard/products');
            revalidatePath(`/menu/${userId}`);
            return { success: true };
        }
        
        // Products exist, delete them first
        const productDeletions = productsSnapshot.docs.map(doc => deleteProductAction(doc.id, userId));
        await Promise.all(productDeletions);

        // Finally, delete the category itself
        await categoryRef.delete();

        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        revalidatePath(`/menu/${userId}`);

        return { success: true };

    } catch (err: any) {
        console.error(`Erreur grave dans deleteCategoryAction pour la catégorie ${categoryId}:`, err);
        return { error: "Une erreur est survenue lors de la suppression de la catégorie." };
    }
}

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
        revalidatePath('/dashboard');
        return { success: true, orderId: docRef.id };
    } catch (err: any) {
        console.error("Erreur dans saveOrderAction :", err);
        return { error: err.message || "Une erreur inconnue est survenue lors de la création de la commande." };
    }
}
