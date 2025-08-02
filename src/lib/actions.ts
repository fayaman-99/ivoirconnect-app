
"use server";

import { revalidatePath } from "next/cache";
import { Order } from "./interfaces";
import { db, storage } from './firebase-admin';
import { EstablishmentSettings, ProductFormData, CategoryFormData, ContactFormData } from './interfaces';
import { generateSlug, isSlugUnique } from './server-database'; // Import helpers from server-database
import { deleteCategoryAndProducts } from "./server-database";
import admin from 'firebase-admin';


export async function saveProductAction(formData: FormData, userId: string) {
    const imageFile = formData.get('imageFile') as File | null;
    const productDataJSON = formData.get('productData') as string;

    if (!productDataJSON) return { error: "Les données du produit sont manquantes." };
    if (!userId) return { error: "L'ID de l'utilisateur est manquant." };
    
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

        delete dataToSave.id;
        
        await docRef.set(dataToSave, { merge: true });

        revalidatePath('/dashboard/products');
        
        return { success: true, id: docId };

    } catch (err: any) {
        console.error("Erreur serveur saveProductAction:", err);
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
            console.warn(`Tentative de suppression d'un produit non trouvé: ${productId}`);
            revalidatePath('/dashboard/products');
            return { success: true };
        }
        
        const product = productSnap.data() as ProductFormData;

        if (product.imagePath) {
            try {
                await storage.bucket().file(product.imagePath).delete();
            } catch (error: any) {
                if (error.code !== 404) {
                    console.error(`Impossible de supprimer l'image ${product.imagePath} du produit ${productId}. Erreur:`, error);
                }
            }
        }
        
        await productRef.delete();

        revalidatePath('/dashboard/products');
        
        return { success: true };

    } catch (err: any) {
        console.error(`Erreur serveur lors de la suppression du produit ${productId}:`, err);
        return { error: "Une erreur est survenue lors de la suppression du produit." };
    }
}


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

        // Si le nom a changé, ou s'il n'y a pas encore de slug, on en génère un nouveau
        if (settingsData.name && (!currentData || currentData.name !== settingsData.name || !currentData.slug)) {
            let baseSlug = generateSlug(settingsData.name);
            let potentialSlug = baseSlug;
            let counter = 1;
            while (!(await isSlugUnique(potentialSlug, userId))) {
                potentialSlug = `${baseSlug}-${counter}`;
                counter++;
            }
            newSlug = potentialSlug;
        }

        if (logoFile && logoFile instanceof File) {
             if (!logoFile.type.startsWith("image/")) {
                throw new Error("Format de fichier non supporté. Seules les images sont autorisées pour le logo.");
            }
            if (currentData?.logoPath) {
                try {
                    await storage.bucket().file(currentData.logoPath).delete();
                } catch (e: any) {
                     if (e.code !== 404) console.warn("L'ancien logo n'a pas pu être supprimé :", e);
                }
            }
            
            const path = `logos/${userId}/${Date.now()}_${logoFile.name}`;
            const bucketFile = storage.bucket().file(path);
            const buffer = Buffer.from(await imageFile.arrayBuffer());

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
        if (currentData && currentData.slug && newSlug && currentData.slug !== newSlug) {
             revalidatePath(`/menu/${currentData.slug}`);
        }
        if(newSlug) {
          revalidatePath(`/menu/${newSlug}`);
        }
     
        return { success: true, newLogoUrl: logoUrl, newSlug: newSlug, oldSlug: currentData?.slug };

    } catch (err: any) {
        console.error("Erreur serveur saveEstablishmentSettingsAction:", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}

export async function saveCategoryAction(categoryData: CategoryFormData, userId: string, categoryId?: string) {
    if (!userId) return { error: "L'ID de l'utilisateur est manquant." };
    if (!categoryData.name?.trim()) return { error: "Le nom de la catégorie ne peut pas être vide." };

    const docId = categoryId || db.collection(`establishments/${userId}/categories`).doc().id;
    const docRef = db.doc(`establishments/${userId}/categories/${docId}`);

    try {
        const dataToSave: any = { name: categoryData.name };

        if (categoryId) { 
            await docRef.update(dataToSave);
        } else {
            dataToSave.createdAt = admin.firestore.FieldValue.serverTimestamp();
            await docRef.set(dataToSave);
        }

        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        
        return { success: true, id: docId };

    } catch (err: any) {
        console.error("Erreur serveur saveCategoryAction:", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}

export async function deleteCategoryAction(categoryId: string, userId: string) {
    if (!categoryId || !userId) {
        return { error: "Les informations sont incomplètes pour supprimer la catégorie." };
    }
    try {
        await deleteCategoryAndProducts(categoryId, userId);
        
        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');

        return { success: true };
    } catch (err: any) {
        console.error(`Erreur interne du serveur lors de la suppression de la catégorie:`, err);
        return { error: "Une erreur est survenue lors de la suppression de la catégorie et de ses produits." };
    }
}

export async function saveOrderAction(orderData: Omit<Order, 'id' | 'createdAt' | 'status' | 'total'>, userId: string) {
    if (!userId) return { error: "ID de l'établissement manquant." };
    if (!orderData.deliveryInfo) return { error: "L'adresse de livraison ou le numéro de table est obligatoire." };
    if (!orderData.items || orderData.items.length === 0) return { error: "La commande est vide." };
    
    const total = orderData.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const docRef = db.collection(`establishments/${userId}/orders`).doc();

    const newOrder: Omit<Order, 'id'> = {
        ...orderData,
        total,
        status: 'pending',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    try {
        await docRef.set(newOrder);
        return { success: true, orderId: docRef.id };
    } catch (err: any) {
        console.error("Erreur serveur saveOrderAction:", err);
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
    } catch (err: any)
{
        console.error("Erreur serveur updateOrderStatusAction:", err);
        return { error: "Une erreur est survenue lors de la mise à jour du statut." };
    }
}

export async function submitContactFormAction(data: ContactFormData): Promise<{ success: boolean; error?: string }> {
    if (!data.name || !data.email || !data.phone || !data.commerceName || !data.commerceType) {
        return { success: false, error: "Veuillez remplir tous les champs obligatoires."};
    }
    try {
        const contactRequestRef = db.collection('contactRequests').doc();
        await contactRequestRef.set({
            ...data,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            status: 'pending', // 'pending', 'contacted', 'closed'
        });
        return { success: true };
    } catch (error: any) {
        console.error("Erreur lors de l'enregistrement de la demande de contact:", error);
        return { success: false, error: "Impossible d'enregistrer la demande de contact pour le moment." };
    }
}
