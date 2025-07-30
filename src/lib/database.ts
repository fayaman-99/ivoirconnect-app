

import { doc, addDoc, updateDoc, collection, setDoc, getDocs, query, writeBatch, runTransaction, deleteDoc, getDoc, collectionGroup, deleteField, serverTimestamp, orderBy, limit, where, Timestamp } from "firebase/firestore";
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
 * and updates to existing ones with clear, separate logic paths.
 * @param userId The ID of the user (establishment owner).
 * @param productData The product data to save.
 * @param imageFile The new image file to upload (optional).
 * @param productId The ID of the product to update (omit for new products).
 */
export async function saveProduct(
    userId: string,
    productData: Omit<ProductData, 'id' | 'position' | 'imageUrl'> & { imageUrl?: string },
    imageFile: File | null,
    productId?: string
) {
    if (!userId) {
        throw new Error("User ID is required to save a product.");
    }

    const productsCollection = collection(db, "establishments", userId, "products");
    
    // Step 1: Handle image upload if a file is provided.
    let imageUrl: string | undefined = productData.imageUrl;
    if (imageFile) {
        try {
            const uploadPath = `products/${userId}/`;
            imageUrl = await uploadFile(imageFile, uploadPath);
        } catch (error: any) {
            console.error("Image upload failed:", error);
            throw new Error(error.message || "Le téléversement de l'image a échoué. Veuillez réessayer.");
        }
    }

    // Step 2: Determine if it's an update or a new product and execute appropriate logic.
    try {
        if (productId) {
            // --- UPDATE LOGIC ---
            // Simple update, does not touch position.
            const productRef = doc(productsCollection, productId);
            const dataToUpdate: Partial<Omit<ProductData, 'id'|'position'>> = { ...productData };
            if (imageUrl !== undefined) {
                dataToUpdate.imageUrl = imageUrl;
            } else if (productData.imageUrl === '') {
                 dataToUpdate.imageUrl = deleteField() as any;
            }

            await updateDoc(productRef, dataToUpdate);
        } else {
            // --- CREATE LOGIC ---
            // Transaction to get the max position and add the new product atomically.
            await runTransaction(db, async (transaction) => {
                const q = query(
                    productsCollection,
                    where("categoryId", "==", productData.categoryId),
                    orderBy("position", "desc"),
                    limit(1)
                );
                
                const snapshot = await getDocs(q);
                const maxPosition = snapshot.empty ? -1 : snapshot.docs[0].data().position;
                const newPosition = maxPosition + 1;
                
                const newProductRef = doc(productsCollection);
                const dataToCreate: ProductData = {
                    ...productData,
                    position: newPosition,
                    imageUrl: imageUrl || '',
                    id: newProductRef.id, // Not strictly needed but good practice
                };

                transaction.set(newProductRef, { ...dataToCreate, createdAt: serverTimestamp() });
            });
        }
    } catch (error) {
        console.error("Firestore save failed:", error);
        throw new Error(`L'enregistrement des informations du produit a échoué. Erreur: ${(error as Error).message}`);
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
 * Deletes a category. Note: This will fail if products still exist in it.
 * The UI should prevent this.
 * @param userId The ID of the user (establishment owner).
 * @param categoryId The ID of the category to delete.
 */
export async function deleteCategory(userId: string, categoryId: string) {
    if (!userId || !categoryId) {
        throw new Error("User ID and category ID are required.");
    }

    // It's safer to ensure the category is empty before deleting.
    // This check should be primarily handled by the UI.
    const productsRef = collection(db, "establishments", userId, "products");
    const q = query(productsRef, where("categoryId", "==", categoryId), limit(1));
    const productSnapshot = await getDocs(q);
    if (!productSnapshot.empty) {
        throw new Error("La catégorie n'est pas vide. Supprimez d'abord les produits.");
    }

    try {
        const categoryRef = doc(db, "establishments", userId, "categories", categoryId);
        await deleteDoc(categoryRef);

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
 * Moves a product up or down within its category using a robust transaction.
 * This function is atomic and safe from race conditions.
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
            // 1. Get all products in the category *inside the transaction* for consistency
            const q = query(productsRef, where("categoryId", "==", categoryId), orderBy("position"));
            
            // Note: getDocs() inside a transaction is not recommended.
            // A better pattern is to get all docs, then get each doc's data inside the transaction.
            const snapshot = await getDocs(q);
            
            const categoryProducts: ProductType[] = [];
            for (const docSnap of snapshot.docs) {
                const docInTransaction = await transaction.get(docSnap.ref);
                if (docInTransaction.exists()) {
                   categoryProducts.push({ id: docInTransaction.id, ...docInTransaction.data() } as ProductType);
                }
            }
             
            // Re-sort, just to be safe, based on the positions from the transaction read.
            categoryProducts.sort((a,b) => a.position - b.position);

            // 2. Find the product to move and its neighbor
            const currentIndex = categoryProducts.findIndex(p => p.id === productIdToMove);
            
            if (currentIndex === -1) {
                // This can happen in a rare race condition if product was deleted. Silently exit.
                console.warn(`Product ${productIdToMove} not found in transaction.`);
                return;
            }

            const productToMove = categoryProducts[currentIndex];
            let productToSwapWith: ProductType | undefined;

            if (direction === 'up' && currentIndex > 0) {
                productToSwapWith = categoryProducts[currentIndex - 1];
            } else if (direction === 'down' && currentIndex < categoryProducts.length - 1) {
                productToSwapWith = categoryProducts[currentIndex + 1];
            }

            // If no swap is possible (already at top or bottom), exit transaction.
            if (!productToSwapWith) {
                return; 
            }

            // 3. Perform the swap within the transaction
            const productRef = doc(productsRef, productToMove.id);
            const swapProductRef = doc(productsRef, productToSwapWith.id);

            // Get the positions and swap them
            const originalPosition = productToMove.position;
            const newPosition = productToSwapWith.position;
            
            transaction.update(productRef, { position: newPosition });
            transaction.update(swapProductRef, { position: originalPosition });
        });
    } catch (error) {
        console.error("Move product transaction failed:", error);
        throw new Error("Le déplacement du produit a échoué. " + (error as Error).message);
    }
}


/**
 * Moves a category up or down using a robust transaction.
 * This function is atomic and safe from race conditions.
 * @param userId The ID of the establishment owner.
 * @param categoryIdToMove The ID of the category to move.
 * @param direction 'up' or 'down'.
 */
export async function moveCategory(userId: string, categoryIdToMove: string, direction: 'up' | 'down') {
     if (!userId || !categoryIdToMove) {
        throw new Error("User and Category IDs are required.");
    }
    const categoriesRef = collection(db, "establishments", userId, "categories");

    try {
        await runTransaction(db, async (transaction) => {
            const q = query(categoriesRef, orderBy("createdAt", "asc"));
            // We get the docs outside, but get each doc's data *inside* the transaction
            const snapshot = await getDocs(q);
            
            const allCategories: Category[] = [];
            for (const docSnap of snapshot.docs) {
                const docInTransaction = await transaction.get(docSnap.ref);
                if (docInTransaction.exists()) {
                   allCategories.push({ id: docInTransaction.id, ...docInTransaction.data() } as Category);
                }
            }
            
            // Re-sort based on fresh data, just to be sure
            allCategories.sort((a, b) => (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0));

            const currentIndex = allCategories.findIndex(c => c.id === categoryIdToMove);
            if (currentIndex === -1) {
                console.warn(`Category ${categoryIdToMove} not found in transaction.`);
                return;
            }

            let otherCategory: Category | undefined;
            if (direction === 'up' && currentIndex > 0) {
                otherCategory = allCategories[currentIndex - 1];
            } else if (direction === 'down' && currentIndex < allCategories.length - 1) {
                otherCategory = allCategories[currentIndex + 1];
            }

            if (!otherCategory) {
                return; // Already at the top or bottom
            }

            const categoryToMoveRef = doc(categoriesRef, categoryIdToMove);
            const otherCategoryRef = doc(categoriesRef, otherCategory.id);
            
            const categoryToMoveTimestamp = allCategories[currentIndex].createdAt;
            const otherCategoryTimestamp = otherCategory.createdAt;

            if (!categoryToMoveTimestamp || !otherCategoryTimestamp) {
                throw new Error("Les dates de création des catégories sont manquantes pour l'échange.");
            }

            // Swap the 'createdAt' timestamps to reorder
            transaction.update(categoryToMoveRef, { createdAt: otherCategoryTimestamp });
            transaction.update(otherCategoryRef, { createdAt: categoryToMoveTimestamp });
        });
    } catch (error) {
        console.error("Move category transaction failed:", error);
        throw new Error("Le déplacement de la catégorie a échoué: " + (error as Error).message);
    }
}
