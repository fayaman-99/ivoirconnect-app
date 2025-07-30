
import { doc, addDoc, updateDoc, collection, setDoc, getDocs, query, where, writeBatch, runTransaction, deleteDoc, getDoc, collectionGroup, deleteField, orderBy, serverTimestamp, limit } from "firebase/firestore";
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
export async function saveProduct(userId: string, productData: Omit<ProductData, 'id'>, imageFile: File | null, productId?: string) {
    if (!userId) {
        throw new Error("User ID is required to save a product.");
    }
    
    let imageUrl = productData.imageUrl || '';

    if (imageFile) {
        try {
            const uploadPath = `products/${userId}/`;
            imageUrl = await uploadFile(imageFile, uploadPath);
        } catch (error: any) {
            console.error("Image upload failed:", error);
            throw new Error(error.message || "Le téléversement de l'image a échoué. Veuillez réessayer.");
        }
    }
    
    const dataToSave = {
        ...productData,
        imageUrl: imageUrl,
    };

    try {
        if (productId) {
            const productRef = doc(db, "establishments", userId, "products", productId);
            await updateDoc(productRef, dataToSave);
        } else {
            const productsCollection = collection(db, "establishments", userId, "products");
            await addDoc(productsCollection, { ...dataToSave, createdAt: serverTimestamp() });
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
 * Creates a new category for an establishment
 * @param userId The ID of the user (establishment owner)
 * @param categoryName The name of the new category
 */
export async function addCategory(userId: string, categoryName: string): Promise<string> {
  if (!userId || !categoryName.trim()) {
    throw new Error("User ID and category name are required.");
  }
  const categoriesRef = collection(db, "establishments", userId, "categories");
  
  // Transaction to get the count and add the new category atomically
  const newCategoryId = await runTransaction(db, async (transaction) => {
    const q = query(categoriesRef, orderBy("position", "desc"), limit(1));
    // We get the documents inside the transaction
    const querySnapshot = await getDocs(q); 
    
    let lastPosition = -1;
    if (!querySnapshot.empty) {
        // Since we query documents, we don't need to use transaction.get here
        lastPosition = querySnapshot.docs[0].data().position;
    }

    const newCategoryData = {
      name: categoryName,
      position: lastPosition + 1,
    };
    
    const newCategoryRef = doc(collection(db, "establishments", userId, "categories"));
    transaction.set(newCategoryRef, newCategoryData);
    
    return newCategoryRef.id;
  });

  return newCategoryId;
}


/**
 * Deletes a category and all products within it.
 * @param userId The ID of the user (establishment owner).
 * @param categoryId The name of the category to delete.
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
 * Moves a product up or down within its category.
 * @param userId The ID of the establishment owner.
 * @param productToMove The product object to be moved.
 * @param allProducts All products for the establishment.
 * @param direction 'up' or 'down'.
 */
export async function moveProduct(userId: string, productToMove: ProductType, allProducts: ProductType[], direction: 'up' | 'down') {
    const productsInCategory = allProducts
        .filter(p => p.categoryId === productToMove.categoryId)
        .sort((a, b) => a.position - b.position);

    const currentIndex = productsInCategory.findIndex(p => p.id === productToMove.id);
    if (currentIndex === -1) return;

    let otherProduct: ProductType | undefined;
    if (direction === 'up' && currentIndex > 0) {
        otherProduct = productsInCategory[currentIndex - 1];
    } else if (direction === 'down' && currentIndex < productsInCategory.length - 1) {
        otherProduct = productsInCategory[currentIndex + 1];
    }
    
    if (otherProduct) {
        const batch = writeBatch(db);
        const productRef = doc(db, "establishments", userId, "products", productToMove.id as string);
        const otherProductRef = doc(db, "establishments", userId, "products", otherProduct.id as string);

        batch.update(productRef, { position: otherProduct.position });
        batch.update(otherProductRef, { position: productToMove.position });

        await batch.commit();
    }
}

/**
 * Moves a category up or down.
 * @param userId The ID of the establishment owner.
 * @param categoryToMove The category object to move.
 * @param allCategories All categories for the establishment.
 * @param direction 'up' or 'down'.
 */
export async function moveCategory(userId: string, categoryToMove: Category, allCategories: Category[], direction: 'up' | 'down') {
    const sortedCategories = [...allCategories].sort((a, b) => a.position - b.position);
    const currentIndex = sortedCategories.findIndex(c => c.id === categoryToMove.id);
    if (currentIndex === -1) return;

    let otherCategory: Category | undefined;
    if (direction === 'up' && currentIndex > 0) {
        otherCategory = sortedCategories[currentIndex - 1];
    } else if (direction === 'down' && currentIndex < sortedCategories.length - 1) {
        otherCategory = sortedCategories[currentIndex + 1];
    }

    if (otherCategory) {
        const batch = writeBatch(db);
        const categoryRef = doc(db, "establishments", userId, "categories", categoryToMove.id);
        const otherCategoryRef = doc(db, "establishments", userId, "categories", otherCategory.id);

        batch.update(categoryRef, { position: otherCategory.position });
        batch.update(otherCategoryRef, { position: categoryToMove.position });
        
        await batch.commit();
    }
}

    