
"use server";

import { revalidatePath } from "next/cache";
import { db as getDb, storage as getStorage } from "./firebase-admin"; // Utiliser l'admin pour les actions serveur
import { serverTimestamp } from "firebase-admin/firestore";
import { Product, EstablishmentSettings } from "./database";

// Type pour les données venant du formulaire
export type ProductFormData = Omit<Product, 'createdAt' | 'updatedAt' | 'id' | 'userId'> & { id?: string };


export async function saveProductAction(formData: FormData, userId: string) {
    const db = getDb();
    const storage = getStorage();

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
                    if (e.code !== 404) { // 404 Not Found
                       console.warn("L'ancienne image n'a pas pu être supprimée :", e);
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
            
            // On rend l'image publique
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
            updatedAt: serverTimestamp(),
        };

        if (imageUrl) {
            dataToSave.imageUrl = imageUrl;
            dataToSave.imagePath = imagePath;
        }
        
        if (!id) {
            dataToSave.createdAt = serverTimestamp();
        }

        delete dataToSave.id;
        
        await docRef.set(dataToSave, { merge: true });
        
        revalidatePath('/dashboard/products');

        return { success: true, id: docId };

    } catch (err: any) {
        console.error("Erreur dans saveProductAction :", err);
        return { error: err.message || "Une erreur inconnue est survenue." };
    }
}


export async function deleteProductAction(productId: string, userId: string) {
    const db = getDb();
    const storage = getStorage();
    if (!productId || !userId) {
        return { error: "Les informations sont incomplètes pour supprimer le produit." };
    }

    try {
        const productRef = db.doc(`establishments/${userId}/products/${productId}`);
        const productSnap = await productRef.get();

        if (!productSnap.exists) {
             throw new Error("Le produit que vous essayez de supprimer n'existe pas.");
        }

        const product = productSnap.data() as Product;

        if (product.imagePath) {
            try {
                await storage.bucket().file(product.imagePath).delete();
            } catch (e: any) {
                 if (e.code !== 404) { // 404 Not Found
                    console.warn("L'image à supprimer n'a pas été trouvée :", e);
                }
            }
        }

        await productRef.delete();
        
        revalidatePath('/dashboard/products');
        return { success: true };

    } catch (err: any) {
         console.error("Erreur dans deleteProductAction :", err);
        return { error: err.message || "Une erreur inconnue est survenue lors de la suppression." };
    }
}

export async function saveEstablishmentSettingsAction(formData: FormData, userId: string) {
    const db = getDb();
    const storage = getStorage();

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
        const currentData = docSnap.exists() ? docSnap.data() as EstablishmentSettings : null;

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
