
"use server";

import { revalidatePath } from "next/cache";
import { admin, db, storage } from "./firebase-admin";
import { Product, EstablishmentSettings, Category } from "./database";

// Type pour les données venant du formulaire
export type ProductFormData = Partial<Product>;
export type CategoryFormData = Omit<Category, 'id' | 'createdAt'>;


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

            // Supprimer l'ancienne image si elle existe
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

    try {
        const productRef = db.doc(`establishments/${userId}/products/${productId}`);
        const productSnap = await productRef.get();

        if (!productSnap.exists) {
             throw new Error("Le produit que vous essayez de supprimer n'existe pas.");
        }

        const product = productSnap.data() as Product;

        // Supprimer l'image du stockage si elle existe
        if (product.imagePath) {
            try {
                await storage.bucket().file(product.imagePath).delete();
            } catch (e: any) {
                 if (e.code !== 404) { // Ignorer si l'image n'existe pas
                    console.warn(`L'image ${product.imagePath} n'a pas été trouvée pour suppression, mais on continue.`);
                }
            }
        }
        // Supprimer le document du produit de la base de données
        await productRef.delete();
        
        revalidatePath('/dashboard/products');
        revalidatePath(`/menu/${userId}`);
        return { success: true };

    } catch (err: any) {
         console.error("Erreur dans deleteProductAction :", err);
        return { error: err.message || "Une erreur inconnue est survenue lors de la suppression." };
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
        const batch = db.batch();

        // 1. Trouver tous les produits de la catégorie
        const productsSnapshot = await productsQuery.get();
        
        // 2. Pour chaque produit, supprimer son image et ajouter sa suppression au batch
        // Cette boucle doit être `for...of` avec `await` pour garantir que les suppressions d'images
        // sont bien terminées avant de commiter le batch.
        for (const productDoc of productsSnapshot.docs) {
            const product = productDoc.data() as Product;
            if (product.imagePath) {
                try {
                    // La suppression de l'image ne peut pas faire partie d'un batch Firestore,
                    // elle doit être exécutée directement et attendue.
                    await storage.bucket().file(product.imagePath).delete();
                } catch (e: any) {
                    if (e.code !== 404) {
                        console.warn(`L'image ${product.imagePath} n'a pas été trouvée ou n'a pas pu être supprimée, on continue. Erreur: ${e.message}`);
                    }
                }
            }
            // Ajouter la suppression du document produit au batch
            batch.delete(productDoc.ref);
        }

        // 3. Ajouter la suppression de la catégorie au batch
        batch.delete(categoryRef);

        // 4. Exécuter le batch
        await batch.commit();

        revalidatePath('/dashboard/settings');
        revalidatePath('/dashboard/products');
        revalidatePath(`/menu/${userId}`);

        return { success: true };

    } catch (err: any) {
        console.error("Erreur dans deleteCategoryAction :", err);
        return { error: err.message || "Une erreur inconnue est survenue lors de la suppression." };
    }
}
