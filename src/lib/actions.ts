
"use server";

import { revalidatePath } from "next/cache";
import { db, storage } from "./firebase";
import { doc, setDoc, serverTimestamp, getDoc, collection, deleteDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { Product } from "./database";

// Type pour les données venant du formulaire
export type ProductFormData = Omit<Product, 'createdAt' | 'updatedAt' | 'id'> & { id?: string };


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
        // IMPORTANT : On commence avec les valeurs existantes pour ne pas les écraser si aucune nouvelle image n'est fournie.
        let imageUrl = productData.imageUrl;
        let imagePath = productData.imagePath;

        // --- GESTION DE L'IMAGE ---
        if (imageFile && imageFile instanceof File) {
            // Valider le type MIME
            if (!imageFile.type.startsWith("image/")) {
                throw new Error("Format de fichier non supporté. Seules les images sont autorisées.");
            }

            // Si c'est une mise à jour et qu'une nouvelle image est fournie, supprimer l'ancienne.
            if (id && imagePath) {
                 try {
                    const oldImageRef = ref(storage, imagePath);
                    await deleteObject(oldImageRef);
                } catch (e: any) {
                    // On ignore l'erreur si le fichier n'existe pas, mais on log les autres erreurs
                    if(e.code !== 'storage/object-not-found') {
                       console.warn("L'ancienne image n'a pas pu être supprimée :", e);
                    }
                }
            }
            
            // Crée un nom de fichier unique pour éviter les conflits
            const path = `products/${userId}/${Date.now()}_${imageFile.name}`;
            const storageRef = ref(storage, path);
            
            // Ajout des métadonnées pour le type de contenu, crucial pour que le navigateur comprenne le fichier
            const metadata = { contentType: imageFile.type };

            const snapshot = await uploadBytes(storageRef, imageFile, metadata);
            imageUrl = await getDownloadURL(snapshot.ref);
            imagePath = path;
        }

        // --- PRÉPARATION DES DONNÉES FIRESTORE ---
        const docId = id || doc(collection(db, `establishments/${userId}/products`)).id;
        const docRef = doc(db, `establishments/${userId}/products`, docId);

        // On part des données existantes
        const dataToSave: any = {
            ...productData,
            userId,
            price: Number(productData.price) || 0,
            updatedAt: serverTimestamp(),
            // Ajoute createdAt seulement si c'est un nouveau produit
            ...(!id && { createdAt: serverTimestamp() })
        };
        
        // On enlève l'id du corps du document, il est déjà dans la référence
        delete dataToSave.id;
        
        // On assigne les nouvelles valeurs d'image (si elles ont changé)
        dataToSave.imageUrl = imageUrl;
        dataToSave.imagePath = imagePath;

        // --- SAUVEGARDE DANS FIRESTORE ---
        await setDoc(docRef, dataToSave, { merge: true });
        
        revalidatePath('/dashboard/products');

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
        const productRef = doc(db, `establishments/${userId}/products`, productId);
        const productSnap = await getDoc(productRef);

        if (!productSnap.exists()) {
             throw new Error("Le produit que vous essayez de supprimer n'existe pas.");
        }

        const product = productSnap.data() as Product;

        // Supprimer l'image associée s'il y en a une
        if (product.imagePath) {
            const imageRef = ref(storage, product.imagePath);
             try {
                await deleteObject(imageRef);
            } catch (e: any) {
                 if (e.code !== 'storage/object-not-found') {
                    console.warn("L'image à supprimer n'a pas été trouvée (peut-être déjà effacée) :", e);
                }
            }
        }

        // Supprimer le document Firestore
        await deleteDoc(productRef);
        
        revalidatePath('/dashboard/products');
        return { success: true };

    } catch (err: any) {
         console.error("Erreur dans deleteProductAction :", err);
        return { error: err.message || "Une erreur inconnue est survenue lors de la suppression." };
    }
}
