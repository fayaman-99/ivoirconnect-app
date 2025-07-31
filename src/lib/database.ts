
import { doc, addDoc, updateDoc, collection, setDoc, getDocs, query, writeBatch, runTransaction, deleteDoc, getDoc, collectionGroup, FieldValue, serverTimestamp, orderBy, limit, where, Timestamp } from "firebase/firestore";
import { db } from "./firebase";
import { uploadFile } from "./firebaseUpload";
import type { Category, Product, Establishment } from "@/types";

/**
 * Saves a product to Firestore, handling both creation and updates, as well as image uploads.
 * This function follows a robust and simple architecture.
 * @param userId The ID of the user (establishment owner).
 * @param productData The product data from the form.
 * @param imageFile The new image file to upload (optional).
 * @param productId The ID of the product to update (omit for new products).
 */
export async function saveProduct(
    userId: string,
    productData: Partial<Product>,
    imageFile: File | null,
    productId?: string
) {
    if (!userId) {
        throw new Error("User ID is required to save a product.");
    }

    const dataToSave: Partial<Product> = { ...productData };

    // 1. Handle image upload if a new file is provided
    if (imageFile) {
        try {
            const uploadPath = `products/${userId}/`;
            // The uploadFile function handles the full upload and returns the download URL
            dataToSave.imageUrl = await uploadFile(imageFile, uploadPath);
        } catch (error) {
            console.error("Image upload failed:", error);
            throw new Error("Le téléversement de l'image a échoué. Veuillez réessayer.");
        }
    }

    // 2. Prepare the final data object for Firestore
    const categoryRef = doc(db, "establishments", userId, "categories", dataToSave.categoryId!);
    const categorySnap = await getDoc(categoryRef);
    if (!categorySnap.exists()) {
        throw new Error("La catégorie sélectionnée n'existe pas.");
    }
    
    const finalProductData: Partial<Omit<Product, 'id' | 'createdAt'>> & { updatedAt?: FieldValue, createdAt?: FieldValue } = {
        name: dataToSave.name!,
        description: dataToSave.description || '',
        price: Number(dataToSave.price) || 0,
        categoryId: dataToSave.categoryId!,
        categoryName: categorySnap.data().name,
        isAvailable: dataToSave.isAvailable !== undefined ? dataToSave.isAvailable : true,
        imageUrl: dataToSave.imageUrl || '', // Use new or existing URL
        position: dataToSave.position || 0,
        updatedAt: serverTimestamp(),
    };


    try {
        if (productId) {
            // Update existing product
            const productRef = doc(db, "establishments", userId, "products", productId);
            await setDoc(productRef, finalProductData, { merge: true });
        } else {
            // Create new product
            const productsCollection = collection(db, "establishments", userId, "products");
            const q = query(productsCollection, orderBy("position", "desc"), limit(1));
            const snapshot = await getDocs(q);
            const lastPosition = snapshot.empty ? -1 : snapshot.docs[0].data().position;
            
            finalProductData.position = lastPosition + 1;
            finalProductData.createdAt = serverTimestamp(); // Set creation timestamp
            
            await addDoc(productsCollection, finalProductData);
        }
    } catch (error) {
        console.error("Firestore save failed:", error);
        throw new Error(`L'enregistrement du produit a échoué. Erreur: ${(error as Error).message}`);
    }
}


/**
 * Saves the establishment settings to Firestore. This function handles the logo upload internally.
 * @param userId The ID of the user (establishment owner).
 * @param settingsData The establishment data to save.
 * @param logoFile The new logo file to upload (optional).
 */
export async function saveEstablishmentSettings(userId: string, settingsData: Partial<Establishment>, logoFile: File | null) {
     if (!userId) {
        throw new Error("User ID is required to save settings.");
    }
    
    let finalLogoUrl = settingsData.logoUrl || '';

    if (logoFile) {
         try {
            const uploadPath = `logos/${userId}/`;
            finalLogoUrl = await uploadFile(logoFile, uploadPath);
        } catch (error: any) {
            console.error("Logo upload failed:", error);
            throw new Error(error.message || "Le téléversement du logo a échoué. Veuillez réessayer.");
        }
    }
    
    const dataToSave: Partial<Establishment> = { 
        ...settingsData,
        logoUrl: finalLogoUrl,
     };
      
    if (!dataToSave.slug && dataToSave.name) {
        const slug = dataToSave.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        dataToSave.slug = slug;
    }
      
    try {
        const establishmentRef = doc(db, "establishments", userId);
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
 * Updates a category's name and updates all associated products.
 * @param userId The ID of the user (establishment owner).
 * @param categoryId The ID of the category to update.
 * @param newName The new name for the category.
 */
export async function updateCategoryName(userId: string, categoryId: string, newName: string) {
    if (!userId || !categoryId || !newName.trim()) {
        throw new Error("User ID, Category ID, and a new name are required.");
    }

    const categoryRef = doc(db, "establishments", userId, "categories", categoryId);
    const productsRef = collection(db, "establishments", userId, "products");

    const batch = writeBatch(db);

    // 1. Update the category document itself
    batch.update(categoryRef, { name: newName.trim() });

    // 2. Find all products in that category and update them
    const productsQuery = query(productsRef, where("categoryId", "==", categoryId));
    const productSnapshots = await getDocs(productsQuery);

    productSnapshots.forEach(productDoc => {
        batch.update(productDoc.ref, { categoryName: newName.trim() });
    });

    try {
        await batch.commit();
    } catch (error) {
        console.error("Error updating category name and products:", error);
        throw new Error("La mise à jour de la catégorie a échoué.");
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
 * Swaps the positions of two products atomically.
 * @param userId The ID of the establishment owner.
 * @param product1Id The ID of the first product.
 * @param product2Id The ID of the second product.
 */
export async function swapProductPositions(
    userId: string,
    product1Id: string,
    product2Id: string,
) {
    if (!userId || !product1Id || !product2Id) {
        throw new Error("User ID and Product IDs are required for swapping.");
    }

    const productsCollection = collection(db, "establishments", userId, "products");
    const product1Ref = doc(productsCollection, product1Id);
    const product2Ref = doc(productsCollection, product2Id);

    try {
        await runTransaction(db, async (transaction) => {
            const product1Doc = await transaction.get(product1Ref);
            const product2Doc = await transaction.get(product2Ref);

            if (!product1Doc.exists() || !product2Doc.exists()) {
                throw new Error("L'un des produits à échanger n'a pas été trouvé.");
            }
            
            const product1Position = product1Doc.data().position;
            const product2Position = product2Doc.data().position;
            
            transaction.update(product1Ref, { position: product2Position });
            transaction.update(product2Ref, { position: product1Position });
        });
    } catch (error) {
        console.error("Swap product positions transaction failed:", error);
        throw new Error("Impossible d'échanger les positions des produits : " + (error as Error).message);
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
    
    return runTransaction(db, async (transaction) => {
        const q = query(categoriesRef, orderBy("createdAt", "asc"));
        const snapshot = await getDocs(q); 
        const categoryDocs = snapshot.docs;
        
        const categories = categoryDocs.map(d => ({ id: d.id, ...d.data() } as Category));
        
        const currentIndex = categories.findIndex(c => c.id === categoryIdToMove);
        if (currentIndex === -1) {
            throw new Error(`Category ${categoryIdToMove} not found.`);
        }

        let otherIndex = -1;
        if (direction === 'up') {
            if (currentIndex > 0) otherIndex = currentIndex - 1;
        } else {
            if (currentIndex < categories.length - 1) otherIndex = currentIndex + 1;
        }

        if (otherIndex === -1) {
            return; // Already at the top or bottom
        }
        
        const categoryToMove = categories[currentIndex];
        const otherCategory = categories[otherIndex];

        const categoryToMoveRef = doc(categoriesRef, categoryToMove.id);
        const otherCategoryRef = doc(categoriesRef, otherCategory.id);

        const tempTimestamp = categoryToMove.createdAt;
        transaction.update(categoryToMoveRef, { createdAt: otherCategory.createdAt });
        transaction.update(otherCategoryRef, { createdAt: tempTimestamp });
    });
}

    