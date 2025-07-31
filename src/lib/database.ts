
import { doc, addDoc, updateDoc, collection, setDoc, getDocs, query, writeBatch, runTransaction, deleteDoc, getDoc, serverTimestamp, orderBy, limit, where } from "firebase/firestore";
import { db } from "./firebase";
import { uploadProductImage, uploadLogoImage, deleteImage } from "./storage";
import type { Category, Product, Establishment } from "@/types";

/**
 * Creates a new product, handling image upload first.
 * @param userId ID of the user (establishment).
 * @param productData Data of the product to create.
 * @param imageFile Optional image file to upload.
 */
export async function createProduct(userId: string, productData: Partial<Product>, imageFile: File | null) {
    console.log("[DB] Lancement de createProduct pour l'utilisateur:", userId);
    if (!userId) throw new Error("L'ID utilisateur est requis pour créer un produit.");

    const dataToSave: Partial<Product> = { ...productData };

    if (imageFile) {
        console.log("[DB] Fichier image détecté. Tentative de téléversement.");
        const { url, path } = await uploadProductImage(imageFile, userId);
        dataToSave.imageUrl = url;
        dataToSave.imagePath = path;
        console.log("[DB] Téléversement réussi. URL:", url);
    }

    const productsCollection = collection(db, "establishments", userId, "products");
    
    const q = query(productsCollection, orderBy("position", "desc"), limit(1));
    const snapshot = await getDocs(q);
    const lastPosition = snapshot.empty ? -1 : snapshot.docs[0].data().position;
    dataToSave.position = lastPosition + 1;
    
    dataToSave.createdAt = serverTimestamp();
    dataToSave.updatedAt = serverTimestamp();

    console.log("[DB] Données prêtes pour Firestore:", dataToSave);
    const docRef = await addDoc(productsCollection, dataToSave);
    console.log("[DB] Produit créé avec succès. ID:", docRef.id);
}

/**
 * Updates an existing product, handling image replacement.
 * @param userId ID of the user (establishment).
 * @param productId ID of the product to update.
 * @param productData Data to update for the product.
 * @param imageFile Optional new image file to upload.
 */
export async function updateProduct(userId: string, productId: string, productData: Partial<Product>, imageFile: File | null) {
    console.log(`[DB] Lancement de updateProduct pour produit ${productId}`);
    if (!userId || !productId) throw new Error("L'ID utilisateur et l'ID produit sont requis.");

    const productRef = doc(db, "establishments", userId, "products", productId);
    const dataToUpdate: Partial<Product> = { ...productData };
    
    if (imageFile) {
        console.log("[DB] Nouveau fichier image détecté. Gestion du remplacement.");
        const oldProductSnap = await getDoc(productRef);
        const oldProductData = oldProductSnap.data() as Product | undefined;

        // Upload new image first
        const { url, path } = await uploadProductImage(imageFile, userId);
        dataToUpdate.imageUrl = url;
        dataToUpdate.imagePath = path;
        console.log("[DB] Nouvelle image téléversée. URL:", url);

        // Then delete the old one if it existed
        if (oldProductData?.imagePath) {
            await deleteImage(oldProductData.imagePath);
        }
    }

    dataToUpdate.updatedAt = serverTimestamp();
    delete dataToUpdate.id; 
    delete dataToUpdate.createdAt;

    console.log("[DB] Données prêtes pour la mise à jour Firestore:", dataToUpdate);
    await updateDoc(productRef, dataToUpdate);
    console.log("[DB] Produit mis à jour avec succès.");
}

/**
 * Saves establishment settings. Handles logo upload internally.
 * @param userId The ID of the user (establishment owner).
 * @param settingsData The establishment data to save.
 * @param logoFile The new logo file to upload (optional).
 */
export async function saveEstablishmentSettings(userId: string, settingsData: Partial<Establishment>, logoFile: File | null) {
    if (!userId) throw new Error("User ID is required to save settings.");
    
    const dataToSave: Partial<Establishment> = { ...settingsData };
    
    if (logoFile) {
        const establishmentDoc = await getDoc(doc(db, "establishments", userId));
        const currentData = establishmentDoc.data() as Establishment | undefined;

        // Upload new logo
        const { url, path } = await uploadLogoImage(logoFile, userId);
        dataToSave.logoUrl = url;

        // Attempt to delete old logo if it had a path (best practice)
        // This is a nice-to-have, not critical if it fails.
        // Note: Our old logo logic didn't save imagePath, so this might not work for old logos.
        if (currentData?.logoUrl && currentData.logoUrl.includes('firebasestorage')) {
             try {
                const oldLogoRef = ref(storage, currentData.logoUrl);
                await deleteObject(oldLogoRef);
                console.log("[DB] Ancien logo supprimé.");
             } catch(error: any) {
                if (error.code === 'storage/object-not-found') {
                    console.log("Ancien logo non trouvé dans storage via URL, c'est normal si la suppression se base sur un path qui n'était pas stocké.")
                } else {
                    console.warn("Échec de la suppression de l'ancien logo, mais poursuite.", error);
                }
             }
        }
    }
      
    if (!dataToSave.slug && dataToSave.name) {
        const slug = dataToSave.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        dataToSave.slug = slug;
    }
      
    const establishmentRef = doc(db, "establishments", userId);
    await setDoc(establishmentRef, dataToSave, { merge: true });
}

/**
 * Creates a new category for an establishment.
 */
export async function addCategory(userId: string, categoryName: string): Promise<void> {
  if (!userId) throw new Error("L'ID de l'utilisateur est requis.");
  if (!categoryName || !categoryName.trim()) throw new Error("Le nom de la catégorie est requis.");
  
  const categoriesRef = collection(db, "establishments", userId, "categories");
  await addDoc(categoriesRef, {
    name: categoryName.trim(),
    createdAt: serverTimestamp(),
  });
}

/**
 * Deletes a category only if it's empty.
 */
export async function deleteCategory(userId: string, categoryId: string) {
    if (!userId || !categoryId) throw new Error("User ID and category ID are required.");

    const productsRef = collection(db, "establishments", userId, "products");
    const q = query(productsRef, where("categoryId", "==", categoryId), limit(1));
    const productSnapshot = await getDocs(q);

    if (!productSnapshot.empty) {
        throw new Error("La catégorie n'est pas vide. Supprimez d'abord les produits.");
    }

    const categoryRef = doc(db, "establishments", userId, "categories", categoryId);
    await deleteDoc(categoryRef);
}

/**
 * Updates a category's name.
 */
export async function updateCategoryName(userId: string, categoryId: string, newName:string) {
    if (!userId || !categoryId || !newName.trim()) throw new Error("User ID, Category ID, and a new name are required.");
    const categoryRef = doc(db, "establishments", userId, "categories", categoryId);
    await updateDoc(categoryRef, { name: newName.trim() });
}

/**
 * Deletes a product and its associated image from storage.
 */
export async function deleteProduct(userId: string, product: Product) {
    if (!userId || !product.id) throw new Error("User ID and Product ID are required.");
    
    if (product.imagePath) {
        await deleteImage(product.imagePath);
    }
    
    const productRef = doc(db, "establishments", userId, "products", product.id);
    await deleteDoc(productRef);
}

/**
 * Updates a product's availability status.
 */
export async function updateProductAvailability(userId: string, productId: string, isAvailable: boolean) {
    if (!userId || !productId) throw new Error("User ID and Product ID are required.");
    const productRef = doc(db, "establishments", userId, "products", productId);
    await updateDoc(productRef, { isAvailable });
}

/**
 * Swaps the positions of two products atomically.
 */
export async function swapProductPositions(userId: string, product1Id: string, product2Id: string) {
    if (!userId || !product1Id || !product2Id) throw new Error("User ID and Product IDs are required.");

    const product1Ref = doc(db, "establishments", userId, "products", product1Id);
    const product2Ref = doc(db, "establishments", userId, "products", product2Id);

    return runTransaction(db, async (transaction) => {
        const product1Doc = await transaction.get(product1Ref);
        const product2Doc = await transaction.get(product2Ref);

        if (!product1Doc.exists() || !product2Doc.exists()) {
            throw new Error("L'un des produits à échanger n'a pas été trouvé.");
        }
        
        const pos1 = product1Doc.data().position;
        const pos2 = product2Doc.data().position;
        
        transaction.update(product1Ref, { position: pos2 });
        transaction.update(product2Ref, { position: pos1 });
    });
}

/**
 * Moves a category up or down atomically.
 */
export async function moveCategory(userId: string, categoryIdToMove: string, direction: 'up' | 'down') {
     if (!userId || !categoryIdToMove) throw new Error("User and Category IDs are required.");
    
     const categoriesRef = collection(db, "establishments", userId, "categories");
    
     return runTransaction(db, async (transaction) => {
        // We get all categories to determine order.
        const q = query(categoriesRef, orderBy("createdAt", "asc"));
        const snapshot = await getDocs(q); 
        const categories = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Category));
        
        const currentIndex = categories.findIndex(c => c.id === categoryIdToMove);
        if (currentIndex === -1) throw new Error("La catégorie à déplacer n'a pas été trouvée.");

        const otherIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;

        if (otherIndex < 0 || otherIndex >= categories.length) {
            return; // Already at the top or bottom
        }
        
        const categoryToMove = categories[currentIndex];
        const otherCategory = categories[otherIndex];

        // Swap their 'createdAt' timestamps
        const tempTimestamp = categoryToMove.createdAt;
        transaction.update(doc(categoriesRef, categoryToMove.id), { createdAt: otherCategory.createdAt });
        transaction.update(doc(categoriesRef, otherCategory.id), { createdAt: tempTimestamp });
    });
}
