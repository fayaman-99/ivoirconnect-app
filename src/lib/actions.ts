
"use server";

import { revalidatePath } from "next/cache";
import { db, storage } from "./firebase";
import { doc, setDoc, serverTimestamp, getDoc, collection, deleteDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { Product } from "./database";

// Type pour les données venant du formulaire
type ProductFormData = Omit<Product, 'createdAt' | 'updatedAt' | 'id'> & { id?: string };


export async function saveProductAction(formData: FormData) {
    const imageFile = formData.get('imageFile') as File | null;
    const productDataJSON = formData.get('productData') as string;

    if (!productDataJSON) {
        return { error: "Les données du produit sont manquantes." };
    }
    
    let productData: ProductFormData;
    try {
        productData = JSON.parse(productDataJSON);
    } catch(e) {
        return { error: "Les données du produit sont mal formattées."};
    }

    const { userId, id } = productData;

    if (!userId) {
        return { error: "L'ID de l'utilisateur est manquant." };
    }

    try {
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
                } catch (e) {
                    console.warn("L'ancienne image n'a pas pu être supprimée (peut-être déjà effacée) :", e);
                }
            }
            
            // Crée un nom de fichier unique pour éviter les conflits
            const path = `products/${userId}/${Date.now()}_${file.name}`;
            const storageRef = ref(storage, path);
            
            // Ajout des métadonnées pour le type de contenu, crucial pour que le navigateur comprenne le fichier
            const metadata = { contentType: file.type };

            const snapshot = await uploadBytes(storageRef, imageFile, metadata);
            imageUrl = await getDownloadURL(snapshot.ref);
            imagePath = path;
        }

        // --- PRÉPARATION DES DONNÉES FIRESTORE ---
        const docId = id || doc(collection(db, `establishments/${userId}/products`)).id;
        const docRef = doc(db, `establishments/${userId}/products`, docId);

        // On commence avec les données de base, sans les champs d'image
        const dataToSave: any = {
            ...productData,
            price: Number(productData.price) || 0,
            updatedAt: serverTimestamp(),
            ...(!id && { createdAt: serverTimestamp() })
        };
        
        // On retire les champs qui ne doivent pas être dans le document final
        delete dataToSave.id;
        delete dataToSave.imageUrl;
        delete dataToSave.imagePath;
        
        // On ajoute les champs d'image UNIQUEMENT s'ils ont une valeur
        if (imageUrl) {
            dataToSave.imageUrl = imageUrl;
        }
        if (imagePath) {
            dataToSave.imagePath = imagePath;
        }


        // --- SAUVEGARDE DANS FIRESTORE ---
        await setDoc(docRef, dataToSave, { merge: true });
        
        // Invalider le cache pour que la page des produits se mette à jour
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
            await deleteObject(imageRef);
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
