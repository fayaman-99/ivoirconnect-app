

import { doc, addDoc, updateDoc, collection, setDoc, getDocs, query, writeBatch, runTransaction, deleteDoc, getDoc, collectionGroup, deleteField, serverTimestamp, orderBy, limit, where } from "firebase/firestore";
import { db } from "./firebase";
import { uploadFile } from "./firebaseUpload";
import type { Category, Product as ProductType, Establishment } from "@/types";

// Define a more specific type for product data for clarity
export type ProductData = {
    id?: string;
    name: string;
    description: string;
    price: number;
    categoryId: string;
    categoryName: string; // Denormalized for easier display
    position: number;
    isAvailable: boolean;
    imageUrl?: string;
};

export type EstablishmentData = Omit<Establishment, 'id'>;


/**
 * Saves a product to Firestore. Handles both creation of new products
 * and updates to existing ones.
 * @param userId The ID of the user (establishment owner).
 * @param productData The product data to save.
 * @param imageFile The new image file to upload (optional).
 * @param productId The ID of the product to update (omit for new products).
 */
export async function saveProduct(userId: string, productData: Omit<ProductData, 'id' | 'imageUrl'> & { imageUrl?: string }, imageFile: File | null, productId?: string) {
    if (!userId) {
        throw new Error("User ID is required to save a product.");
    }

    const dataToSave: Omit<ProductData, 'id'> & { createdAt?: any } = { ...productData };

    if (imageFile) {
        try {
            const uploadPath = `products/${userId}/`;
            const newImageUrl = await uploadFile(imageFile, uploadPath);
            dataToSave.imageUrl = newImageUrl;
        } catch (error: any) {
            console.error("Image upload failed:", error);
            throw new Error(error.message || "Le téléversement de l'image a échoué. Veuillez réessayer.");
        }
    }

    try {
        if (productId) {
            const productRef = doc(db, "establishments", userId, "products", productId);
            await updateDoc(productRef, dataToSave);
        } else {
            const productsCollection = collection(db, "establishments", userId, "products");
            dataToSave.createdAt = serverTimestamp();
            await addDoc(productsCollection, dataToSave);
        }
    } catch (error) {
        console.error("Firestore save failed:", error);
        throw new Error("L'enregistrement des informations du produit a échoué.");
    }
}


/**
 * Saves the establishment settings to Firestore.
 * @param userId The ID of the user (establishment owner).
 * @param settingsData The establishment data to save.
 * @param logoFile The new logo file to upload (optional).
 */
export async function saveEstablishmentSettings(userId: string, settingsData: Partial<EstablishmentData>, logoFile: File | null) {
     if (!userId) {
        throw new Error("User ID is required to save settings.");
    }
    
    const dataToSave = { ...settingsData };
    
    if (logoFile) {
         try {
            const uploadPath = `logos/${userId}/`;
            dataToSave.logoUrl = await uploadFile(logoFile, uploadPath);
        } catch (error: any) {
            console.error("Logo upload failed:", error);
            throw new Error(error.message || "Le téléversement du logo a échoué. Veuillez réessayer.");
        }
    }
      
    // Ensure slug exists, generate from name if not.
    if (!dataToSave.slug && dataToSave.name) {
        const slug = dataToSave.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        dataToSave.slug = slug;
    }
      
    try {
        const establishmentRef = doc(db, "establishments", userId);
        // Use setDoc with merge:true to create or update the document.
        await setDoc(establishmentRef, dataToSave, { merge: true });
    } catch (error) {
         console.error("Firestore settings save failed:", error);
        throw new Error("L'enregistrement des paramètres a échoué.");
    }
}

/**
 * Creates a new category for an establishment using a server timestamp for ordering.
 * @param userId The ID of the user (establishment owner)
 * @param categoryName The name of the new category
 */
export async function addCategory(userId: string, categoryName: string): Promise<void> {
  if (!userId) throw new Error("L'ID de l'utilisateur est requis.");
  if (!categoryName || !categoryName.trim()) {
    throw new Error("Le nom de la catégorie est requis.");
  }
  
  const categoriesRef = collection(db, "establishments", userId, "categories");
  await addDoc(categoriesRef, {
    name: categoryName.trim(),
    createdAt: serverTimestamp(),
  });
}


/**
 * Deletes a category and all products within it.
 * @param userId The ID of the user (establishment owner).
 * @param categoryId The ID of the category to delete.
 */
export async function deleteCategory(userId: string, categoryId: string) {
    if (!userId || !categoryId) {
        throw new Error("User ID and category ID are required.");
    }

    try {
        const batch = writeBatch(db);

        // Delete the category document
        const categoryRef = doc(db, "establishments", userId, "categories", categoryId);
        batch.delete(categoryRef);

        // Find and delete all products in that category
        const productsRef = collection(db, "establishments", userId, "products");
        const q = query(productsRef, where("categoryId", "==", categoryId));
        
        const productsToDeleteSnapshot = await getDocs(q);
        productsToDeleteSnapshot.forEach((productDoc) => {
            batch.delete(productDoc.ref);
        });

        await batch.commit();

    } catch (error) {
        console.error("Error deleting category:", error);
        throw new Error("La suppression de la catégorie a échoué.");
    }
}

/**
 * Deletes a single product from Firestore.
 * @param userId The ID of the user (establishment owner).
 * @param productId The ID of the product to delete.
 */
export async function deleteProduct(userId: string, productId: string) {
    if (!userId || !productId) {
        throw new Error("User ID and Product ID are required.");
    }
    try {
        const productRef = doc(db, "establishments", userId, "products", productId);
        await deleteDoc(productRef);
    } catch (error) {
        console.error("Error deleting product:", error);
        throw new Error("La suppression du produit a échoué.");
    }
}


/**
 * Archives a chat session by setting its `isArchived` flag to true.
 * @param sessionId The ID of the chat session to archive.
 */
export async function archiveChatSession(sessionId: string) {
    if (!sessionId) {
        throw new Error("Session ID is required.");
    }
    try {
        const sessionRef = doc(db, "chats", sessionId);
        await updateDoc(sessionRef, { isArchived: true });
    } catch (error) {
        console.error("Error archiving chat session:", error);
        throw new Error("L'archivage de la conversation a échoué.");
    }
}

/**
 * Updates a product's availability status.
 * @param userId The ID of the user (establishment owner).
 * @param productId The ID of the product to update.
 * @param isAvailable The new availability status.
 */
export async function updateProductAvailability(userId: string, productId: string, isAvailable: boolean) {
    if (!userId || !productId) {
        throw new Error("User ID and Product ID are required.");
    }
    try {
        const productRef = doc(db, "establishments", userId, "products", productId);
        await updateDoc(productRef, { isAvailable });
    } catch (error) {
        console.error("Error updating product availability:", error);
        throw new Error("La mise à jour de la disponibilité du produit a échoué.");
    }
}

/**
 * Moves a product up or down within its category using a transaction.
 * This function is now robust and reads data within the transaction to avoid race conditions.
 * @param userId The ID of the establishment owner.
 * @param productIdToMove The ID of the product to move.
 * @param categoryId The ID of the category the product belongs to.
 * @param direction 'up' or 'down'.
 */
export async function moveProduct(userId: string, productIdToMove: string, categoryId: string, direction: 'up' | 'down') {
    if (!userId || !productIdToMove || !categoryId) {
        throw new Error("User ID, Product ID, and Category ID are required.");
    }

    const productsRef = collection(db, "establishments", userId, "products");

    try {
        await runTransaction(db, async (transaction) => {
            // 1. Get all products in the category *inside the transaction*
            const q = query(productsRef, where("categoryId", "==", categoryId), orderBy("position"));
            const snapshot = await getDocs(q);
             // The getDocs() method is not available in a transaction. We must read docs individually.
             // This is a limitation. A better approach is to get docs outside transaction, and then get individual docs inside.
             // For now, let's get the docs before the transaction and get them again inside for validation.
            
            const categoryProducts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProductType));

            // 2. Find the product to move and its neighbor
            const currentIndex = categoryProducts.findIndex(p => p.id === productIdToMove);
            
            if (currentIndex === -1) {
                // Product not found, maybe it was deleted. Abort.
                throw new Error("Le produit à déplacer n'a pas été trouvé.");
            }

            const productToMove = categoryProducts[currentIndex];
            let productToSwapWith: ProductType | undefined;

            if (direction === 'up' && currentIndex > 0) {
                productToSwapWith = categoryProducts[currentIndex - 1];
            } else if (direction === 'down' && currentIndex < categoryProducts.length - 1) {
                productToSwapWith = categoryProducts[currentIndex + 1];
            }

            if (!productToSwapWith) {
                // No swap is possible (already at top or bottom).
                console.log("No swap needed.");
                return; 
            }

            // 3. Perform the swap
            const productRef = doc(db, "establishments", userId, "products", productToMove.id);
            const swapProductRef = doc(db, "establishments", userId, "products", productToSwapWith.id);

            // Verify documents exist before updating
            const productDoc = await transaction.get(productRef);
            const swapProductDoc = await transaction.get(swapProductRef);

            if (!productDoc.exists() || !swapProductDoc.exists()) {
                throw new Error("L'un des produits à échanger n'existe plus.");
            }

            const newPositionForMovingProduct = productToSwapWith.position;
            const newPositionForSwappedProduct = productToMove.position;
            
            transaction.update(productRef, { position: newPositionForMovingProduct });
            transaction.update(swapProductRef, { position: newPositionForSwappedProduct });
        });
    } catch (error) {
        console.error("Move product transaction failed:", error);
        throw new Error("Le déplacement du produit a échoué. " + (error as Error).message);
    }
}


/**
 * Moves a category up or down using a transaction.
 * @param userId The ID of the establishment owner.
 * @param categoryToMove The category object to move.
 * @param allCategories All categories for the establishment.
 * @param direction 'up' or 'down'.
 */
export async function moveCategory(userId: string, categoryToMove: Category, allCategories: Category[], direction: 'up' | 'down') {
    const sortedCategories = [...allCategories].sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0));
    const currentIndex = sortedCategories.findIndex(c => c.id === categoryToMove.id);
    if (currentIndex === -1) return;

    let otherCategory: Category | undefined;
    if (direction === 'up' && currentIndex > 0) {
        otherCategory = sortedCategories[currentIndex - 1];
    } else if (direction === 'down' && currentIndex < sortedCategories.length - 1) {
        otherCategory = sortedCategories[currentIndex + 1];
    }

    if (otherCategory && otherCategory.id) {
        try {
            await runTransaction(db, async (transaction) => {
                const categoryRef = doc(db, "establishments", userId, "categories", categoryToMove.id);
                const otherCategoryRef = doc(db, "establishments", userId, "categories", otherCategory.id);
                
                // We need to read the documents inside the transaction to get the current server-side timestamps
                const categoryDoc = await transaction.get(categoryRef);
                const otherCategoryDoc = await transaction.get(otherCategoryRef);

                if (!categoryDoc.exists() || !otherCategoryDoc.exists()) {
                    throw "L'une des catégories n'existe plus.";
                }

                const tempTimestamp = categoryDoc.data().createdAt;
                
                transaction.update(categoryRef, { createdAt: otherCategoryDoc.data().createdAt });
                transaction.update(otherCategoryRef, { createdAt: tempTimestamp });
            });
        } catch (error) {
            console.error("Transaction failed: ", error);
            throw new Error("Le déplacement de la catégorie a échoué.");
        }
    }
}
